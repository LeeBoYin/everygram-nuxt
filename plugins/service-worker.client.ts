/**
 * Lets the app start without a connection, see `modules/offline-start`. Only for
 * someone who is signed in: visitors have nothing to see offline, and it
 * downloads the whole app.
 */
export default defineNuxtPlugin(() => {
    const isOff = useRuntimeConfig().public.SERVICE_WORKER === 'off';
    if (import.meta.dev || !('serviceWorker' in navigator)) return;

    if (isOff) {
        // fetches the worker that removes itself, or the browser may take a day
        navigator.serviceWorker
            .getRegistration()
            .then((registration) => registration?.update())
            .catch(() => {});
        return;
    }

    onNuxtReady(() => {
        const { user } = storeToRefs(useUserStore());
        watch(
            user,
            async (newUser) => {
                if (!newUser) return;
                try {
                    await navigator.serviceWorker.register('/sw.js', {
                        updateViaCache: 'none',
                    });
                } catch (error) {
                    // the app works without it as long as there is a connection
                    console.warn('Failed to set up the offline start', error);
                }
            },
            { immediate: true },
        );
    });
});
