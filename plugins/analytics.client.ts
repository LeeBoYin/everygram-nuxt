// Here rather than in `use-pwa-install`, which only the mobile menu uses: an
// install from the browser's own button would be missed on other pages.
export default defineNuxtPlugin(() => {
    window.addEventListener('appinstalled', () => {
        analyticsUtils.log(constants.ANALYTICS_EVENTS.INSTALL_PWA);
    });
});
