// how long to wait for the result after coming back from the Google window: it
// takes much longer to notice that the window was closed without signing in
const MAX_COVER_MS = 4000;

const isEnteringApp = ref(false);

export default function () {
    const { signInWithGoogle, isSigningIn } = useSignInActions();
    const { isLargeScreen, isTouchDevice } = useDeviceMeta();

    // On a phone the Google window covers the whole page. The page behind it is
    // covered too, so it doesn't show between that window and the gears.
    const coverPage = () => {
        if (isLargeScreen.value || !isTouchDevice.value) return () => {};
        let timer: ReturnType<typeof setTimeout> | undefined;
        const uncover = () => {
            clearTimeout(timer);
            document.removeEventListener('visibilitychange', onVisible);
            isEnteringApp.value = false;
        };
        const onVisible = () => {
            if (document.visibilityState !== 'visible') return;
            clearTimeout(timer);
            timer = setTimeout(uncover, MAX_COVER_MS);
        };
        document.addEventListener('visibilitychange', onVisible);
        isEnteringApp.value = true;
        return uncover;
    };

    const onSignInWithGoogle = async () => {
        analyticsUtils.log(constants.ANALYTICS_EVENTS.CLICK_SIGN_IN_BUTTON, {
            sign_in_method: 'google',
        });
        const uncover = coverPage();
        try {
            const result = await signInWithGoogle();
            if (result === 'signed_in') {
                await navigateTo('/gears');
            }
        } finally {
            uncover();
        }
    };

    return {
        onSignInWithGoogle,
        isSigningIn,
        isEnteringApp: readonly(isEnteringApp),
    };
}
