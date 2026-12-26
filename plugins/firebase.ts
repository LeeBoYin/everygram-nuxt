import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
    browserLocalPersistence,
    browserPopupRedirectResolver,
    browserSessionPersistence,
    connectAuthEmulator,
    getAuth,
    indexedDBLocalPersistence,
    initializeAuth,
    type Auth,
} from 'firebase/auth';
import { _getInstance } from '@firebase/auth/internal';

// must match `scripts/emulators.mjs` and the bucket used by the functions
const EMULATOR_CONFIG = {
    apiKey: 'demo-api-key',
    authDomain: 'demo-everygram.firebaseapp.com',
    projectId: 'demo-everygram',
    storageBucket: 'everygram.appspot.com',
    appId: 'demo-app-id',
};
let isEmulatorConnected = false;

// Firestore is connected when it is loaded, see `utils/load-firestore.ts`
const connectEmulators = async (app: FirebaseApp) => {
    const [
        { connectFunctionsEmulator, getFunctions },
        { connectStorageEmulator, getStorage },
    ] = await Promise.all([
        import('firebase/functions'),
        import('firebase/storage'),
    ]);
    // the plugin runs again on every server side render
    if (isEmulatorConnected) return;
    connectFunctionsEmulator(
        getFunctions(app, 'asia-northeast1'),
        EMULATOR_HOST,
        5001,
    );
    connectStorageEmulator(getStorage(app), EMULATOR_HOST, 9199);
    isEmulatorConnected = true;
};
// The Functions emulator decodes App Check tokens without verifying them, but
// still rejects calls that have none. Production rejects this unsigned token.
const EMULATOR_APP_CHECK_OPTIONS = {
    getToken: async () => {
        const encode = (value: object) =>
            btoa(JSON.stringify(value))
                .replace(/\+/g, '-')
                .replace(/\//g, '_')
                .replace(/=+$/, '');
        const expireTimeMillis = Date.now() + 60 * 60 * 1000;
        const header = encode({ alg: 'none', typ: 'JWT' });
        const payload = encode({
            sub: EMULATOR_CONFIG.appId,
            exp: Math.floor(expireTimeMillis / 1000),
        });
        return {
            token: `${header}.${payload}.emulator`,
            expireTimeMillis,
        };
    },
};

// On phones and Safari, Firebase first loads the code of the Google sign-in and
// only then says who is signed in: about 130 KB that everyone would wait for. So
// it is left out, except when coming back from Google, and `stores/user.ts`
// passes it along when it is needed.
const initializeAuthWithoutWaiting = (app: FirebaseApp) =>
    initializeAuth(app, {
        // the same as `getAuth` uses
        persistence: [
            indexedDBLocalPersistence,
            browserLocalPersistence,
            browserSessionPersistence,
        ],
        popupRedirectResolver: isGoogleRedirectPending()
            ? browserPopupRedirectResolver
            : undefined,
    });

// If the code only starts to load with the tap on the sign-in button, the
// Google window can open too late and gets blocked. So someone who may sign in
// gets it once the page has loaded. Firebase has no public way to ask for it.
const preloadGoogleSignIn = async (auth: Auth) => {
    try {
        const resolver = _getInstance<{
            _shouldInitProactively: boolean;
            _initialize: (auth: Auth) => Promise<unknown>;
        }>(browserPopupRedirectResolver);
        if (resolver._shouldInitProactively) await resolver._initialize(auth);
    } catch (error) {
        // tried again when signing in
        console.warn('Failed to preload the Google sign-in', error);
    }
};

export default defineNuxtPlugin({
    name: 'firebase.client',
    async setup(nuxtApp) {
        // this is the equivalent of a normal functional plugin
        // initialize Firebase app
        const config = useRuntimeConfig();
        // never in a production build
        const useEmulator =
            import.meta.dev && String(config.public.USE_EMULATOR) === 'true';
        const firebaseConfig = {
            apiKey: config.public.FIREBASE_API_KEY as string,
            authDomain: resolveAuthDomain({
                configuredAuthDomain: config.public
                    .FIREBASE_AUTH_DOMAIN as string,
                currentHostname: process.client
                    ? window.location.hostname
                    : undefined,
            }),
            databaseURL: config.public.FIREBASE_DATABASE_URL as string,
            projectId: config.public.FIREBASE_PROJECT_ID as string,
            storageBucket: config.public.FIREBASE_STORAGE_BUCKET as string,
            messagingSenderId: config.public
                .FIREBASE_MESSAGING_SENDER_ID as string,
            appId: config.public.FIREBASE_APP_ID as string,
        };

        const app = initializeApp(
            useEmulator ? EMULATOR_CONFIG : firebaseConfig,
        );

        if (useEmulator) await connectEmulators(app);
        // the server only reads public data
        if (import.meta.server) return;

        const auth = initializeAuthWithoutWaiting(app);
        if (useEmulator) {
            connectAuthEmulator(auth, `http://${EMULATOR_HOST}:9099`);
        }

        setAppCheckStarter(async () => {
            const {
                CustomProvider,
                getToken,
                initializeAppCheck,
                onTokenChanged,
                ReCaptchaV3Provider,
            } = await import('firebase/app-check');
            const appCheck = initializeAppCheck(app, {
                provider: useEmulator
                    ? new CustomProvider(EMULATOR_APP_CHECK_OPTIONS)
                    : new ReCaptchaV3Provider(
                          config.public.RECAPTCHA_SITE_KEY as string,
                      ),
                isTokenAutoRefreshEnabled: true, // Optional: enables auto-refresh of tokens
            });
            analyticsUtils.setAppCheck({
                getToken: (forceRefresh) => getToken(appCheck, forceRefresh),
                onTokenChanged: (listener) => {
                    onTokenChanged(appCheck, listener);
                },
            });
        });

        if (
            hasLocalDataOwner() ||
            isGoogleRedirectPending() ||
            isClearingLocalData()
        ) {
            // likely needed, so don't wait until it is known who is signed in
            loadFirestore().catch(() => {}); // the user store tries again
        }
        waitForPageLoad().then(async () => {
            startAppCheck().catch(() => {}); // tried again when it is needed
            await auth.authStateReady();
            if (!auth.currentUser) await preloadGoogleSignIn(auth);
        });
    },
    hooks: {
        // You can directly register Nuxt app runtime hooks here
        'app:beforeMount'() {},
        'vue:setup'() {},
        'app:created'() {},
    },
});
