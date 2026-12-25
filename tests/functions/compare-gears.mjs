// The script which compares `gear` with `userGears`, against the emulator.
// Usage: npm run test:functions (starts the emulators)
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const require = createRequire(
    new URL('../../functions/package.json', import.meta.url),
);
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

// refuse to run against a real project
assert.ok(process.env.FIRESTORE_EMULATOR_HOST, 'Emulator not set');
// not the project of the other files, as the script reads every gear
const projectId = 'demo-everygram-compare';
const db = getFirestore(initializeApp({ projectId }, projectId));

const SCRIPT = fileURLToPath(
    new URL('../../functions/scripts/compare-gears.mjs', import.meta.url),
);
const run = (args = [], env = {}) =>
    new Promise((resolve) => {
        execFile(
            process.execPath,
            [SCRIPT, ...args],
            { env: { ...process.env, GCLOUD_PROJECT: projectId, ...env } },
            (error, stdout, stderr) =>
                resolve({ code: error?.code ?? 0, stdout, stderr }),
        );
    });

describe('compare gears', { timeout: 60_000 }, () => {
    before(async () => {
        const gear = {
            name: 'Tent',
            weight: 900,
            role: { u1: 'owner' },
            created: FieldValue.serverTimestamp(),
        };
        const batch = db.batch();
        batch.set(db.doc('gear/a'), gear);
        batch.set(db.doc('userGears/u1'), {
            gears: { a: { ...gear, id: 'a', category: 'others' } },
        });
        await batch.commit();
    });

    test('exits with 0 if all copies are the same', async () => {
        const { code, stdout, stderr } = await run();
        assert.equal(code, 0, stderr);
        assert.match(stdout, /"isIdentical": true/);
    });

    test('exits with 2 if something differs', async () => {
        await db.doc('gear/a').update({ weight: 800 });
        const { code, stdout } = await run();
        assert.equal(code, 2);
        assert.match(stdout, /"weight": 1/);
    });

    test('does not read a real project which is not named', async () => {
        const { code, stderr } = await run([], { FIRESTORE_EMULATOR_HOST: '' });
        assert.equal(code, 1);
        assert.match(stderr, /--project/);
    });
});
