import {
    getAuth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    signInWithPopup,
    signInWithRedirect,
    getRedirectResult,
    GoogleAuthProvider,
    updateProfile,
} from 'firebase/auth';
import type { User } from 'firebase/auth';

export type GoogleSignInResult = 'signed_in' | 'redirect' | 'cancelled';

export const useUserStore = defineStore('userStore', () => {
    const auth = getAuth();
    const user = ref<null | User>(null);
    const isInitialized = ref(false);
    // false until the persisted session is restored: `user` is null meanwhile
    // even for a signed-in user, so do not show signed-out UI before this
    const isAuthReady = ref(false);
    const unsubscribeOnAuthStateChangedRef = ref<null | (() => void)>(null);

    return {
        user,
        isAuthReady,
        isLoggedIn: computed(() => user.value !== null),
        initialize: () => {
            if (isInitialized.value) {
                return;
            }
            unsubscribeOnAuthStateChangedRef.value = onAuthStateChanged(
                auth,
                (authUser) => {
                    user.value = authUser || null;
                },
            );
            waitForAuthReady().then(() => {
                isAuthReady.value = true;
            });

            isInitialized.value = true;
        },
        destroy: () => {
            unsubscribeOnAuthStateChangedRef.value?.();
            isInitialized.value = false;
        },
        signUpWithEmail: async ({
            email,
            password,
        }: {
            email: string;
            password: string;
        }) => {
            try {
                await createUserWithEmailAndPassword(auth, email, password);
            } catch (error) {
                console.error(error);
                throw error;
            }
        },
        signInWithEmail: async ({
            email,
            password,
        }: {
            email: string;
            password: string;
        }) => {
            // Sign in with email and password
            try {
                await signInWithEmailAndPassword(auth, email, password);
            } catch (error) {
                console.error(error);
                throw error;
            }
        },
        signOutUser: async () => {
            try {
                await signOut(auth);
                analyticsUtils.log(constants.ANALYTICS_EVENTS.SIGN_OUT);
            } catch (error) {
                console.error(error);
                throw error;
            }
        },
        signInWithGoogle: async (): Promise<GoogleSignInResult> => {
            const provider = new GoogleAuthProvider();

            if (isStandaloneDisplay()) {
                markGoogleRedirectPending();
                await signInWithRedirect(auth, provider);
                return 'redirect';
            }

            try {
                await signInWithPopup(auth, provider);
                analyticsUtils.log(constants.ANALYTICS_EVENTS.SIGN_IN, {
                    sign_in_method: 'google',
                });
                return 'signed_in';
            } catch (error) {
                if (shouldFallbackToRedirect(error)) {
                    markGoogleRedirectPending();
                    await signInWithRedirect(auth, provider);
                    return 'redirect';
                }
                if (isPopupCancelledError(error)) {
                    return 'cancelled';
                }
                console.error(error);
                throw error;
            }
        },
        handleGoogleRedirectResult: async (): Promise<boolean> => {
            try {
                const result = await getRedirectResult(auth);
                const wasRedirectPending = consumeGoogleRedirectPending();
                if (result?.user) {
                    analyticsUtils.log(constants.ANALYTICS_EVENTS.SIGN_IN, {
                        sign_in_method: 'google',
                    });
                    return true;
                }
                // Some browsers restore the session via onAuthStateChanged even
                // when getRedirectResult returns null.
                if (wasRedirectPending) {
                    const authUser = await waitForAuthReady();
                    if (authUser) {
                        analyticsUtils.log(constants.ANALYTICS_EVENTS.SIGN_IN, {
                            sign_in_method: 'google',
                        });
                        return true;
                    }
                }
                return false;
            } catch (error) {
                consumeGoogleRedirectPending();
                console.error(error);
                throw error;
            }
        },
        updateUserProfile: async (profileData: Partial<ProfileData>) => {
            if (!user.value) {
                return;
            }

            // validate profileData
            if (!profileData.displayName && !profileData.photoURL) {
                throw new Error(
                    'Profile data must contain displayName or photoURL',
                );
            }

            try {
                await updateProfile(user.value, profileData);
            } catch (error) {
                console.error(error);
                throw error;
            }
        },
    };
});
