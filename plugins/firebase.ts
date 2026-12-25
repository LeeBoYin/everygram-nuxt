import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
    CustomProvider,
    initializeAppCheck,
    ReCaptchaV3Provider,
} from 'firebase/app-check';
import {
    browserLocalPersistence,
    browserPopupRedirectResolver,
    browserSessionPersistence,
    connectAuthEmulator,
    getAuth,
    indexedDBLocalPersistence,
    initializeAuth,
} from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';
import { connectFunctionsEmulator, getFunctions } from 'firebase/functions';
import { connectStorageEmulator, getStorage } from 'firebase/storage';

// must match `scripts/emulators.mjs` and the bucket used by the functions
const EMULATOR_CONFIG = {
    apiKey: 'demo-api-key',
    authDomain: 'demo-everygram.firebaseapp.com',
    projectId: 'demo-everygram',
    storageBucket: 'everygram.appspot.com',
    appId: 'demo-app-id',
};
// ports are set in `firebase.json`
const EMULATOR_HOST = '127.0.0.1';
let isEmulatorConnected = false;

const connectEmulators = (app: FirebaseApp) => {
    // the plugin runs again on every server side render
    if (isEmulatorConnected) {
        return;
    }
    connectAuthEmulator(getAuth(app), `http://${EMULATOR_HOST}:9099`);
    connectFirestoreEmulator(getFirestore(app), EMULATOR_HOST, 8080);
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
const createEmulatorAppCheckProvider = () =>
    new CustomProvider({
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
    });

// On phones and Safari, Firebase first loads the code of the Google sign-in and
// only then says who is signed in. Someone who is signed in would wait for it on
// every start, so it is left out for them: `stores/user.ts` passes it along when
// it is needed. Without it, a popup can open too late after the tap and gets
// blocked, so it is still loaded early for someone who has to sign in.
const initializeAuthWithoutWaiting = (app: FirebaseApp) => {
    const needsSignIn = !hasLocalDataOwner() || isGoogleRedirectPending();
    initializeAuth(app, {
        // the same as `getAuth` uses
        persistence: [
            indexedDBLocalPersistence,
            browserLocalPersistence,
            browserSessionPersistence,
        ],
        popupRedirectResolver: needsSignIn
            ? browserPopupRedirectResolver
            : undefined,
    });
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

        // the server keeps nothing between requests
        if (import.meta.client) {
            await initializeLocalData(app);
            initializeAuthWithoutWaiting(app);
        }
        if (useEmulator) {
            connectEmulators(app);
        }

        // run only in client side, not on server side render
        if (process.client) {
            // Initialize App Check
            const appCheck = initializeAppCheck(app, {
                provider: useEmulator
                    ? createEmulatorAppCheckProvider()
                    : new ReCaptchaV3Provider(
                          config.public.RECAPTCHA_SITE_KEY as string,
                      ),
                isTokenAutoRefreshEnabled: true, // Optional: enables auto-refresh of tokens
            });
            analyticsUtils.setAppCheck(appCheck);
        }
    },
    hooks: {
        // You can directly register Nuxt app runtime hooks here
        'app:beforeMount'() {},
        'vue:setup'() {},
        'app:created'() {},
    },
});
