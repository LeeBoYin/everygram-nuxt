import {
    browserPopupRedirectResolver,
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
    getAdditionalUserInfo,
} from 'firebase/auth';
import type { Auth, User } from 'firebase/auth';

export type GoogleSignInResult = 'signed_in' | 'redirect' | 'cancelled';

// email sign-in has no screen yet
const logGoogleSignIn = (isNewUser: boolean) => {
    const { SIGN_IN, SIGN_UP } = constants.ANALYTICS_EVENTS;
    analyticsUtils.log(isNewUser ? SIGN_UP : SIGN_IN, {
        sign_in_method: 'google',
    });
};

const leaveForGoogle = async (auth: Auth, provider: GoogleAuthProvider) => {
    markGoogleRedirectPending();
    const undoReturnUrl = returnToGearsAfterRedirect();
    try {
        await signInWithRedirect(auth, provider, browserPopupRedirectResolver);
    } catch (error) {
        consumeGoogleRedirectPending();
        undoReturnUrl();
        throw error;
    }
};

export const useUserStore = defineStore('userStore', () => {
    const auth = getAuth();
    const user = ref<null | User>(null);
    const isInitialized = ref(false);
    // false until the persisted session is restored: `user` is null meanwhile
    // even for a signed-in user, so do not show signed-out UI before this
    const isAuthReady = ref(false);
    const isSigningOut = ref(false);
    const unsubscribeOnAuthStateChangedRef = ref<null | (() => void)>(null);

    return {
        user,
        isAuthReady,
        isSigningOut,
        isLoggedIn: computed(() => user.value !== null),
        initialize: () => {
            if (isInitialized.value) {
                return;
            }
            unsubscribeOnAuthStateChangedRef.value = onAuthStateChanged(
                auth,
                async (authUser) => {
                    // the other stores use Firestore as soon as there is a user
                    if (authUser) await loadFirestoreUntilDone();
                    // it may have changed meanwhile
                    user.value = auth.currentUser;
                },
            );
            waitForAuthReady().then(async (authUser) => {
                if (authUser) {
                    await loadFirestoreUntilDone();
                    user.value = auth.currentUser;
                }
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
        /** Then loads the home page, see `plugins/user-store-init.client.ts` */
        signOutUser: async () => {
            isSigningOut.value = true;
            // before signing out, while it still counts as this user
            analyticsUtils.log(constants.ANALYTICS_EVENTS.SIGN_OUT);
            analyticsUtils.endSession();
            // the other tabs look at it as soon as they notice
            const keepLocalData = releaseLocalData();
            const userId = auth.currentUser?.uid;
            try {
                await signOut(auth);
                if (userId) clearPendingEdits(userId);
            } catch (error) {
                keepLocalData();
                isSigningOut.value = false;
                console.error(error);
                throw error;
            }
        },
        signInWithGoogle: async (): Promise<GoogleSignInResult> => {
            loadFirestore().catch(() => {}); // ready when signed in
            const provider = new GoogleAuthProvider();

            if (isStandaloneDisplay()) {
                await leaveForGoogle(auth, provider);
                return 'redirect';
            }

            try {
                const result = await signInWithPopup(
                    auth,
                    provider,
                    browserPopupRedirectResolver,
                );
                logGoogleSignIn(!!getAdditionalUserInfo(result)?.isNewUser);
                return 'signed_in';
            } catch (error) {
                if (shouldFallbackToRedirect(error)) {
                    await leaveForGoogle(auth, provider);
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
                const result = await getRedirectResult(
                    auth,
                    browserPopupRedirectResolver,
                );
                const wasRedirectPending = consumeGoogleRedirectPending();
                if (result?.user) {
                    logGoogleSignIn(!!getAdditionalUserInfo(result)?.isNewUser);
                    return true;
                }
                // Some browsers restore the session via onAuthStateChanged even
                // when getRedirectResult returns null.
                if (wasRedirectPending) {
                    const authUser = await waitForAuthReady();
                    if (authUser) {
                        // no result to ask: a new account signed in
                        // for the first time when it was created
                        const { creationTime, lastSignInTime } =
                            authUser.metadata;
                        logGoogleSignIn(creationTime === lastSignInTime);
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
