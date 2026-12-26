import type { FirebaseApp } from 'firebase/app';
import {
    clearIndexedDbPersistence,
    getFirestore,
    initializeFirestore,
    memoryLocalCache,
    persistentLocalCache,
    persistentMultipleTabManager,
    terminate,
    waitForPendingWrites,
} from './firestore/lazy.ts';

/**
 * The user's data is kept on the device, so the app can show it before the
 * network answers. It belongs to one user: it is removed when that user signs
 * out, or another one signs in. Firestore can only remove it before it is used, so this
 * happens when the page loads again.
 */
const OWNER_KEY = 'everygram_local_data_owner';
// the user whose `gear` docs are all on the device
const GEARS_KEY = 'everygram_local_data_gears';
const CLEAR_KEY = 'everygram_local_data_clear';
// also in `modules/offline-start/worker.js`
const PHOTO_CACHE = 'everygram-photos';
const CLEAR_TIMEOUT_MS = 3000;
const PENDING_TIMEOUT_MS = 3000;

// blocked storage throws; there is no data on the device then either
const read = (key: string) => {
    try {
        return localStorage.getItem(key);
    } catch {
        return null;
    }
};
const write = (key: string, value: string | null) => {
    try {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
    } catch {
        // see `read`
    }
};

/** The user has signed out, but the data is still on the device */
export const isClearingLocalData = () => read(CLEAR_KEY) !== null;

/** To be called once, before anything else uses Firestore. */
export const initializeLocalData = async (app: FirebaseApp) => {
    const db = initializeFirestore(app, {
        localCache: persistentLocalCache({
            tabManager: persistentMultipleTabManager(),
        }),
    });
    if (!read(CLEAR_KEY)) return;
    write(GEARS_KEY, null);
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
        await Promise.race([
            Promise.all([
                clearIndexedDbPersistence(db),
                // missing on http pages
                globalThis.caches?.delete(PHOTO_CACHE),
            ]),
            new Promise((_, reject) => {
                timer = setTimeout(
                    () => reject(new Error('Timed out')),
                    CLEAR_TIMEOUT_MS,
                );
            }),
        ]);
        write(CLEAR_KEY, null);
    } catch (error) {
        // Another tab still holds the data, e.g. one that Safari has paused. This
        // Firestore would wait for it with everything it is asked, so take a new
        // one that keeps nothing. Clearing is tried again when the page is loaded
        // the next time.
        console.warn('Failed to clear the local data', error);
        terminate(db).catch(() => {});
        initializeFirestore(app, { localCache: memoryLocalCache() });
    } finally {
        clearTimeout(timer);
    }
};

/** Known before Firebase has restored the session, so it may have expired */
export const hasLocalDataOwner = () => read(OWNER_KEY) !== null;

let hasSignedIn = false;
/**
 * To be called when it is known who is signed in. Returns true if the page has
 * to be loaded again, because its data was removed or has to be.
 */
export const claimLocalData = (userId: string | null) => {
    const owner = read(OWNER_KEY);
    if (!userId) {
        // An expired session has not given up the data: it may hold changes
        // that are not saved on the server yet. Signing out has, in any tab.
        return hasSignedIn && !owner;
    }
    hasSignedIn = true;
    if (owner === userId) return false;
    write(OWNER_KEY, userId);
    if (!owner) return false;
    write(GEARS_KEY, null);
    write(CLEAR_KEY, '1');
    return true;
};

/**
 * To be called before signing out: the data is removed when the page loads
 * again. Returns a function to keep it after all.
 */
export const releaseLocalData = () => {
    const owner = read(OWNER_KEY);
    write(OWNER_KEY, null);
    write(GEARS_KEY, null);
    write(CLEAR_KEY, '1');
    return () => {
        write(OWNER_KEY, owner);
        write(CLEAR_KEY, null);
    };
};

/** Until then, the device may only have some of them */
export const hasGearsOnDevice = (userId: string) => read(GEARS_KEY) === userId;
export const markGearsOnDevice = (userId: string) => {
    if (!hasGearsOnDevice(userId)) write(GEARS_KEY, userId);
};

/** Whether there are changes that only this device has */
export const hasUnsavedLocalData = async () => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
        return await Promise.race([
            // right away if there are none, also without a connection
            waitForPendingWrites(getFirestore()).then(() => false),
            new Promise<boolean>((resolve) => {
                timer = setTimeout(() => resolve(true), PENDING_TIMEOUT_MS);
            }),
        ]);
    } catch {
        return false;
    } finally {
        clearTimeout(timer);
    }
};
