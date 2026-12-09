import { getAuth, type User } from 'firebase/auth';

// IndexedDB can hang (private mode, a broken store): stop waiting and treat
// the visitor as signed out instead of showing a loader forever.
const AUTH_READY_TIMEOUT_MS = 5000;

// Resolves once Firebase has restored the persisted session, so `null` means
// signed out, not "not known yet".
export const waitForAuthReady = async (): Promise<User | null> => {
    const auth = getAuth();
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    try {
        await Promise.race([
            auth.authStateReady(),
            new Promise<void>((resolve) => {
                timeoutId = setTimeout(() => {
                    console.warn('Timed out waiting for the auth state');
                    resolve();
                }, AUTH_READY_TIMEOUT_MS);
            }),
        ]);
    } finally {
        clearTimeout(timeoutId);
    }
    return auth.currentUser;
};

// The app was opened from the home screen, not in a browser tab.
export const isStandaloneDisplay = () =>
    window.matchMedia('(display-mode: standalone)').matches ||
    // iOS Safari before display-mode support
    (window.navigator as Navigator & { standalone?: boolean }).standalone ===
        true;
