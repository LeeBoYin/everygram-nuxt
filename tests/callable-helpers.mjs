// Calls functions of the emulator the way the frontend does
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

export const require = createRequire(
    new URL('../functions/package.json', import.meta.url),
);
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');

// refuse to run against a real project
assert.ok(process.env.FIRESTORE_EMULATOR_HOST, 'Firestore emulator not set');

const open = (projectId, name) => {
    const db = getFirestore(initializeApp({ projectId }, name));
    const read = async (path) => (await db.doc(path).get()).data();
    return { db, read };
};
/** What the functions of the emulator read and write */
export const { db, read } = open('demo-everygram', 'emulator');
/**
 * A project without triggers, for running `functions/lib` directly: many writes
 * would keep the triggers busy, and the tests of other files waiting.
 */
export const openWithoutTriggers = (projectId) => open(projectId);

const encode = (value) =>
    Buffer.from(JSON.stringify(value)).toString('base64url');
// the Functions emulator decodes App Check tokens without verifying them
const appCheckToken = `${encode({ alg: 'none' })}.${encode({ sub: 'demo-app-id' })}.emulator`;

export const signUp = async () => {
    const response = await fetch(
        'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-api-key',
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ returnSecureToken: true }),
        },
    );
    const { idToken, localId } = await response.json();
    return { idToken, uid: localId };
};

export const call = async (name, data, { idToken, appCheck = true } = {}) => {
    const response = await fetch(
        `http://127.0.0.1:5001/demo-everygram/asia-northeast1/${name}`,
        {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...(appCheck && { 'X-Firebase-AppCheck': appCheckToken }),
                ...(idToken && { Authorization: `Bearer ${idToken}` }),
            },
            body: JSON.stringify({ data }),
        },
    );
    return response.json();
};
