/** Resolves once the page has loaded and the browser has nothing better to do */
export const waitForPageLoad = async () => {
    if (document.readyState !== 'complete') {
        await new Promise((resolve) =>
            window.addEventListener('load', resolve, { once: true }),
        );
    }
    await new Promise<void>((resolve) => {
        // missing in Safari
        if (window.requestIdleCallback) {
            window.requestIdleCallback(() => resolve(), { timeout: 2000 });
        } else setTimeout(resolve, 200);
    });
};
