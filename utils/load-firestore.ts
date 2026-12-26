import { getApp } from 'firebase/app';
import { loadFirestoreSdk } from './firestore/lazy.ts';

// the ports are in `firebase.json`
export const EMULATOR_HOST = '127.0.0.1';
const RETRY_DELAY_MS = 3000;

const load = async () => {
    const app = getApp();
    // before the first request, which needs its token
    const [{ getFirestore, connectFirestoreEmulator }] = await Promise.all([
        loadFirestoreSdk(),
        startAppCheck(),
    ]);
    // the server keeps nothing between requests
    if (import.meta.client) await initializeLocalData(app);
    if (import.meta.dev && app.options.projectId?.startsWith('demo-')) {
        connectFirestoreEmulator(getFirestore(app), EMULATOR_HOST, 8080);
    }
};

let loading: Promise<void> | undefined;
/** Loads Firestore once, and prepares the data kept on the device */
export const loadFirestore = () => {
    loading ??= load().catch((error) => {
        loading = undefined;
        throw error;
    });
    return loading;
};

/** Doesn't give up: without Firestore, the app would keep loading forever */
export const loadFirestoreUntilDone = async () => {
    for (;;) {
        try {
            return await loadFirestore();
        } catch (error) {
            console.warn('Failed to load Firestore, trying again', error);
            await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
        }
    }
};
