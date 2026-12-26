// Firestore is a third of the code that every page would load, but visitors who
// are not signed in don't need it. Code that every page has imports it from here
// instead of from `firebase/firestore`. It works as soon as `loadFirestore` is
// done, which the user store waits for: with a `user`, Firestore is ready.
import type * as Sdk from './sdk.ts';

let sdk: typeof Sdk | undefined;

export const loadFirestoreSdk = async () => {
    sdk ??= await import('./sdk.ts');
    return sdk;
};

/** For the classes, e.g. `Timestamp` */
export const getFirestoreSdk = () => {
    if (!sdk) throw new Error('Firestore is not loaded yet');
    return sdk;
};

type FunctionName = {
    [Name in keyof typeof Sdk]: (typeof Sdk)[Name] extends (
        ...args: never[]
    ) => unknown
        ? Name
        : never;
}[keyof typeof Sdk];

const lazy = <Name extends FunctionName>(name: Name) =>
    ((...args: unknown[]) =>
        (getFirestoreSdk()[name] as (...args: unknown[]) => unknown)(
            ...args,
        )) as (typeof Sdk)[Name];

export const clearIndexedDbPersistence = lazy('clearIndexedDbPersistence');
export const collection = lazy('collection');
export const deleteDoc = lazy('deleteDoc');
export const deleteField = lazy('deleteField');
export const doc = lazy('doc');
export const getDoc = lazy('getDoc');
export const getDocFromCache = lazy('getDocFromCache');
export const getDocFromServer = lazy('getDocFromServer');
export const getDocs = lazy('getDocs');
export const getFirestore = lazy('getFirestore');
export const initializeFirestore = lazy('initializeFirestore');
export const limit = lazy('limit');
export const memoryLocalCache = lazy('memoryLocalCache');
export const onSnapshot = lazy('onSnapshot');
export const orderBy = lazy('orderBy');
export const persistentLocalCache = lazy('persistentLocalCache');
export const persistentMultipleTabManager = lazy(
    'persistentMultipleTabManager',
);
export const query = lazy('query');
export const runTransaction = lazy('runTransaction');
export const serverTimestamp = lazy('serverTimestamp');
export const setDoc = lazy('setDoc');
export const startAfter = lazy('startAfter');
export const terminate = lazy('terminate');
export const updateDoc = lazy('updateDoc');
export const waitForPendingWrites = lazy('waitForPendingWrites');
export const where = lazy('where');
export const writeBatch = lazy('writeBatch');
