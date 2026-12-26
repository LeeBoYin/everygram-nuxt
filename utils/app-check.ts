// App Check proves to the backend that a request comes from the app. It loads
// reCAPTCHA, which would slow down the first page of a visitor. So it starts
// right before the first request that needs it, or once the page has loaded.
let start: (() => Promise<void>) | undefined;
let starting: Promise<void> | undefined;

/** Set by the Firebase plugin, in the browser only */
export const setAppCheckStarter = (starter: () => Promise<void>) => {
    start = starter;
};

/** To be awaited before using Firestore, Functions or Storage */
export const startAppCheck = async () => {
    starting ??= start?.().catch((error) => {
        starting = undefined;
        throw error;
    });
    await starting;
};
