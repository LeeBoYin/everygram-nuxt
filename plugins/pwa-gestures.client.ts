/**
 * Prevent accidental pinch-to-zoom and double-tap-to-zoom when running as an
 * installed standalone PWA (iOS WebKit ignores viewport user-scalable=no, and
 * keeping the viewport meta scalable preserves WCAG AA compliance in browsers).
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

    let lastTouchEnd = 0;
    const interactiveSelector =
        'a, button, input, textarea, select, label, [role="button"]';

    const preventDoubleTapZoom = (event: TouchEvent) => {
        const now = Date.now();
        const target = event.target as HTMLElement | null;
        if (
            now - lastTouchEnd <= 300 &&
            (!target || !target.closest(interactiveSelector))
        ) {
            event.preventDefault();
        }
        lastTouchEnd = now;
    };

    document.addEventListener('gesturestart', prevent, { passive: false });
    document.addEventListener('gesturechange', prevent, { passive: false });
    document.addEventListener('touchmove', preventMultiTouch, {
        passive: false,
    });
    document.addEventListener('touchend', preventDoubleTapZoom, {
        passive: false,
    });
});
