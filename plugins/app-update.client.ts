// Nuxt only looks for a new version once an hour, and its timer stands still
// while a phone keeps the app in the background: this also looks when the user
// comes back to the app.
const MIN_CHECK_INTERVAL_MS = 5 * 60 * 1000;

export default defineNuxtPlugin((nuxtApp) => {
    const { baseURL, buildAssetsDir, buildId } = useRuntimeConfig().app;
    const { isUpdateReady, showUpdatePrompt } = useAppUpdate();
    const manifestUrl = `${baseURL}/${buildAssetsDir}/builds/latest.json`
        // the parts may or may not have slashes of their own
        .replace(/\/{2,}/g, '/');
    let lastCheckAt = Date.now(); // the page was just loaded

    // called by Nuxt's own check too
    nuxtApp.hook('app:manifest:update', showUpdatePrompt);

    const checkForUpdate = async () => {
        lastCheckAt = Date.now();
        try {
            const response = await fetch(`${manifestUrl}?${lastCheckAt}`, {
                priority: 'low',
            });
            if (!response.ok) return;
            const latest = await response.json();
            // Nuxt's check may have been faster
            if (!latest?.id || latest.id === buildId || isUpdateReady.value) {
                return;
            }
            // makes Nuxt load the new version at the next change of the page
            await nuxtApp.callHook('app:manifest:update', latest);
        } catch {
            // offline, the next check will tell
        }
    };

    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState !== 'visible') return;
        if (isUpdateReady.value) showUpdatePrompt();
        else if (Date.now() - lastCheckAt >= MIN_CHECK_INTERVAL_MS) {
            checkForUpdate();
        }
    });
});
