/**
 * Lets the app start without a connection, see `modules/offline-start`. Only for
 * someone who is signed in: visitors have nothing to see offline, and it
 * downloads the whole app.
 */
export default defineNuxtPlugin(() => {
    const isOff = useRuntimeConfig().public.SERVICE_WORKER === 'off';
    if (import.meta.dev || !('serviceWorker' in navigator)) return;

    if (isOff) {
        // `worker-off.js` does the same, but only once the old worker is idle
        const remove = async () => {
            const registration =
                await navigator.serviceWorker.getRegistration();
            await registration?.unregister();
            const names = await caches.keys();
            await Promise.all(
                names
                    .filter((name) => name.startsWith('everygram-'))
                    .map((name) => caches.delete(name)),
            );
        };
        remove().catch((error) =>
            console.warn('Failed to remove the offline start', error),
        );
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
