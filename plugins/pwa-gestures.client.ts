/**
 * Prevent accidental two-finger pinch-to-zoom when running as an installed
 * standalone PWA (iOS WebKit ignores viewport user-scalable=no, and keeping
 * the viewport meta scalable preserves WCAG AA compliance in normal browsers).
 */
export default defineNuxtPlugin(() => {
    const isStandalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true;

    if (!isStandalone) {
        return;
    }

    const prevent = (event: Event) => {
        event.preventDefault();
    };

    const preventMultiTouch = (event: TouchEvent) => {
        if (event.touches.length > 1) {
            event.preventDefault();
        }
    };

    document.addEventListener('gesturestart', prevent, { passive: false });
    document.addEventListener('gesturechange', prevent, { passive: false });
    document.addEventListener('touchmove', preventMultiTouch, {
        passive: false,
    });
});
