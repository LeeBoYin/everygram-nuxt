// The script which repairs differences between `gear` and `userGears`, against
// the emulator.
// Usage: npm run test:functions (starts the emulators)
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, beforeEach, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const require = createRequire(
    new URL('../../functions/package.json', import.meta.url),
);
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, Timestamp } = require('firebase-admin/firestore');

// refuse to run against a real project
assert.ok(process.env.FIRESTORE_EMULATOR_HOST, 'Emulator not set');
// not the project of the other files, as the script reads every gear
const projectId = 'demo-everygram-repair';
const db = getFirestore(initializeApp({ projectId }, projectId));
const dir = mkdtempSync(join(tmpdir(), 'repair-gears-'));

const run = (name, ...args) =>
    new Promise((resolve) => {
        const script = fileURLToPath(
            new URL(`../../functions/scripts/${name}.mjs`, import.meta.url),
        );
        execFile(
            process.execPath,
            [script, ...args],
            { env: { ...process.env, GCLOUD_PROJECT: projectId } },
            (error, stdout, stderr) =>
                resolve({ code: error?.code ?? 0, stdout, stderr }),
        );
    });
const at = (millis) => Timestamp.fromMillis(millis);
const read = async () => ({
    gears: Object.fromEntries(
        (await db.collection('gear').get()).docs.map((d) => [d.id, d.data()]),
    ),
    copies: (await db.doc('userGears/u1').get()).data().gears,
});

describe('repair gears', { timeout: 120_000 }, () => {
    let before;
    let backup;
    beforeEach(async (t) => {
        backup = join(dir, `${t.name.replace(/\W/g, '-')}.json`);
        const gear = {
            name: 'Tent',
            weight: 900,
            category: 'shelter',
            role: { u1: 'owner' },
            created: at(1000),
            updated: at(2000),
        };
        const { role, created, ...withoutOwner } = gear;
        const batch = db.batch();
        for (const id of ['newer', 'owner', 'same', 'unclear']) {
            batch.set(db.doc(`gear/${id}`), gear);
        }
        batch.set(db.doc('userGears/u1'), {
            gears: {
                newer: {
                    ...gear,
                    id: 'newer',
                    name: 'Tent 2',
                    price: 5,
                    updated: at(3000),
                },
                owner: { ...withoutOwner, id: 'owner', role: {} },
                same: { ...gear, id: 'same' },
                unclear: { ...gear, id: 'unclear', weight: 1 },
            },
        });
        await batch.commit();
        before = await read();
    });
    after(() => rmSync(dir, { recursive: true, force: true }));

    test('only shows a preview by default', async () => {
        const { code, stdout, stderr } = await run('repair-gears');
        assert.equal(code, 0, stderr);
        assert.match(stdout, /To repair: 2, manual: 1/);
        assert.deepEqual(await read(), before);
    });

    test('repairs, and takes it back from the backup', async () => {
        const args = ['--apply', '--expect', '2', '--backup', backup];
        const { code, stdout, stderr } = await run('repair-gears', ...args);
        assert.equal(code, 0, stderr);
        assert.match(stdout, /Written: 2, skipped as changed: 0/);

        const { gears, copies } = await read();
        assert.equal(gears.newer.name, 'Tent 2');
        for (const id of ['newer', 'owner', 'same']) {
            assert.deepEqual(copies[id], { ...gears[id], id });
        }
        assert.deepEqual(gears.unclear, before.gears.unclear);
        assert.deepEqual(copies.unclear, before.copies.unclear);

        const restored = await run('repair-gears', '--restore', backup);
        assert.equal(restored.code, 0, restored.stderr);
        assert.deepEqual(await read(), before);
    });

    test('changes nothing if the number is another one', async () => {
        const args = ['--apply', '--expect', '3', '--backup', backup];
        const { code, stderr } = await run('repair-gears', ...args);
        assert.equal(code, 1);
        assert.match(stderr, /nothing was changed/);
        assert.deepEqual(await read(), before);
    });

    test('a restore skips a gear which was changed since', async () => {
        const args = ['--apply', '--expect', '2', '--backup', backup];
        await run('repair-gears', ...args);
        await db.doc('gear/newer').update({ name: 'Mine', updated: at(9000) });
        const { code, stdout } = await run('repair-gears', '--restore', backup);
        assert.equal(code, 2);
        assert.match(stdout, /Written: 1, skipped as changed: 1/);
        assert.equal((await read()).gears.newer.name, 'Mine');
    });
});
