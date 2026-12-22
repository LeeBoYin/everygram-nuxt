import type { GoogleSignInResult } from '~/stores/user';

export default function () {
    const userStore = useUserStore();
    const isSigningIn = ref(false);
    const { errorToast } = useErrorToast();

    return {
        isSigningIn,
        signInWithGoogle: async (): Promise<GoogleSignInResult | 'error'> => {
            isSigningIn.value = true;
            const timeoutId = setTimeout(() => {
                isSigningIn.value = false;
            }, 10000);
            let result: GoogleSignInResult | 'error' = 'error';
            try {
                result = await userStore.signInWithGoogle();
                return result;
            } catch (error) {
                errorToast('Failed to sign in with Google', error);
                return 'error';
            } finally {
                clearTimeout(timeoutId);
                if (result !== 'redirect') {
                    isSigningIn.value = false;
                }
            }
        },
    };
}
