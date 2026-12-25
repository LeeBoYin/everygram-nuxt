import { getAuth, type User } from 'firebase/auth';

// IndexedDB can hang (private mode, a broken store): stop waiting and treat
// the visitor as signed out instead of showing a loader forever.
const AUTH_READY_TIMEOUT_MS = 5000;
// coming back from Google, the sign-in itself still has to be completed
const REDIRECT_READY_TIMEOUT_MS = 20_000;

// Resolves once Firebase has restored the persisted session, so `null` means
// signed out, not "not known yet".
export const waitForAuthReady = async (): Promise<User | null> => {
    const auth = getAuth();
    const timeoutMs = isGoogleRedirectPending()
        ? REDIRECT_READY_TIMEOUT_MS
        : AUTH_READY_TIMEOUT_MS;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    try {
        await Promise.race([
            auth.authStateReady(),
            new Promise<void>((resolve) => {
                timeoutId = setTimeout(() => {
                    console.warn('Timed out waiting for the auth state');
                    resolve();
                }, timeoutMs);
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

const FIRST_PARTY_AUTH_HOSTNAMES = new Set([
    'everygram.app',
    'www.everygram.app',
    'develop--everygram.netlify.app',
]);
const GOOGLE_REDIRECT_PENDING_KEY = 'everygram_google_redirect_pending';

/**
 * Uses the app's own hostname on production domains where `/__/auth/*` is
 * reverse-proxied to Firebase Hosting so Safari ITP does not block redirect
 * auth state, while keeping the configured `firebaseapp.com` domain on
 * localhost and Netlify deploy previews.
 */
export const resolveAuthDomain = ({
    configuredAuthDomain,
    currentHostname,
}: {
    configuredAuthDomain: string;
    currentHostname?: string;
}): string => {
    if (currentHostname && FIRST_PARTY_AUTH_HOSTNAMES.has(currentHostname)) {
        return currentHostname;
    }
    return configuredAuthDomain;
};

export const getFirebaseAuthErrorCode = (
    error: unknown,
): string | undefined => {
    if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        typeof (error as { code?: unknown }).code === 'string'
    ) {
        return (error as { code: string }).code;
    }
    return undefined;
};

export const shouldFallbackToRedirect = (error: unknown): boolean => {
    const code = getFirebaseAuthErrorCode(error);
    return (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment'
    );
};

export const isPopupCancelledError = (error: unknown): boolean => {
    const code = getFirebaseAuthErrorCode(error);
    return (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request'
    );
};

export const markGoogleRedirectPending = () => {
    try {
        window.sessionStorage.setItem(GOOGLE_REDIRECT_PENDING_KEY, '1');
    } catch {
        // Ignore storage errors (e.g. restricted private browsing)
    }
};

export const isGoogleRedirectPending = (): boolean => {
    try {
        return (
            window.sessionStorage.getItem(GOOGLE_REDIRECT_PENDING_KEY) === '1'
        );
    } catch {
        return false;
    }
};

export const consumeGoogleRedirectPending = (): boolean => {
    try {
        const pending =
            window.sessionStorage.getItem(GOOGLE_REDIRECT_PENDING_KEY) === '1';
        window.sessionStorage.removeItem(GOOGLE_REDIRECT_PENDING_KEY);
        return pending;
    } catch {
        return false;
    }
};

/**
 * Google sends the user back to the URL the page has when leaving. From the
 * home page that would show it once more before the gears, so it leaves as
 * `/gears`. Returns a function to undo it when the page is not left after all.
 */
export const returnToGearsAfterRedirect = () => {
    const { pathname, href } = window.location;
    if (pathname !== '/') return () => {};
    const restore = () => {
        window.removeEventListener('pageshow', onPageShow);
        window.history.replaceState(window.history.state, '', href);
    };
    // went back instead of signing in, and the browser kept the page
    const onPageShow = (event: PageTransitionEvent) => {
        if (event.persisted) restore();
    };
    window.addEventListener('pageshow', onPageShow);
    window.history.replaceState(window.history.state, '', '/gears');
    return restore;
};
