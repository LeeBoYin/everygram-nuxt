// 修正 `gear` 和 `userGears` 裡不一致的裝備。預設只預覽，不會修改資料。
// 畫面只印數量與欄位名，不印內容、使用者或裝備的 id。
//
// - `userGears` 較新：把內容補到 `gear`，保留使用者現在看到的樣子
// - `role` 和 `created`：一律以 `gear` 為準，改 `userGears`
// - 更新時間相同，而 `userGears` 只是缺欄位或只有預設值：從 `gear` 補齊
// - 其他無法確定的情況：列為 manual，不修改
//
// 用法（正式專案都要加 --project <id>，沒有加就只能用模擬器）：
//   npm --prefix functions run repair:gears                                    預覽
//   npm --prefix functions run repair:gears -- --out <path>                    預覽，並把完整明細寫進檔案
//   npm --prefix functions run repair:gears -- --apply --expect <n> --backup <path>  修正
//   npm --prefix functions run repair:gears -- --restore <path>                從備份還原
//
// --expect 是預覽時看到的修正件數，不同就不會寫入。
// 明細和備份含有使用者的裝備內容：不要提交到 git，用完請刪除。
//
// 結束代碼：0 完成，1 執行失敗，2 有些裝備在這期間被改過而略過
import { readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import {
    FieldPath,
    FieldValue,
    Timestamp,
    getFirestore,
} from 'firebase-admin/firestore';
import { initFirebase, readGears } from './init-firebase.mjs';
import {
    decode,
    encode,
    invert,
    isUnchanged,
    planRepairs,
    toPreview,
    toWrites,
} from './repair-gears-lib.mjs';

const toUpdateArgs = (prefix, change) =>
    toWrites(change).flatMap(([field, value]) => [
        new FieldPath(...prefix, field),
        value === undefined ? FieldValue.delete() : value,
    ]);

/** Writes both sides at once, unless the user changed the gear meanwhile */
const write = (db, { uid, gearId, gear, copy }) =>
    db.runTransaction(async (transaction) => {
        const gearRef = db.doc(`gear/${gearId}`);
        const userGearsRef = db.doc(`userGears/${uid}`);
        const [gearSnap, userGearsSnap] = await transaction.getAll(
            gearRef,
            userGearsRef,
        );
        const currentGear = gearSnap.data();
        const currentCopy = userGearsSnap.data()?.gears?.[gearId];
        if (
            !currentGear ||
            !currentCopy ||
            !isUnchanged(currentGear, gear) ||
            !isUnchanged(currentCopy, copy)
        ) {
            return false;
        }
        const gearArgs = toUpdateArgs([], gear);
        const copyArgs = toUpdateArgs(['gears', gearId], copy);
        if (gearArgs.length) transaction.update(gearRef, ...gearArgs);
        if (copyArgs.length) transaction.update(userGearsRef, ...copyArgs);
        return true;
    });

const writeAll = async (db, repairs) => {
    let written = 0;
    // one after another: many of them are in the same `userGears` doc
    for (const repair of repairs) {
        if (await write(db, repair)) written += 1;
    }
    const skipped = repairs.length - written;
    console.log(`Written: ${written}, skipped as changed: ${skipped}`);
    if (skipped) process.exitCode = 2;
};

// `wx`: never replaces an earlier backup. Only readable by the user.
const saveJson = (path, value) =>
    writeFileSync(path, `${JSON.stringify(encode(value), null, 2)}\n`, {
        flag: 'wx',
        mode: 0o600,
    });

try {
    const { values: options } = parseArgs({
        options: {
            project: { type: 'string' },
            out: { type: 'string' },
            apply: { type: 'boolean' },
            expect: { type: 'string' },
            backup: { type: 'string' },
            restore: { type: 'string' },
        },
    });
    if (options.apply && (!options.expect || !options.backup)) {
        throw new Error('--apply needs --expect <n> and --backup <path>');
    }
    if (options.apply && options.restore) {
        throw new Error('--apply and --restore can not be used together');
    }

    const project = initFirebase(options.project);
    const db = getFirestore();
    console.log(`Project: ${project}`);

    if (options.restore) {
        const backup = decode(
            JSON.parse(readFileSync(options.restore, 'utf8')),
            Timestamp,
        );
        if (backup.project !== project) {
            throw new Error(`The backup is of "${backup.project}"`);
        }
        console.log(`Restoring ${backup.repairs.length} gears`);
        await writeAll(db, backup.repairs.map(invert));
    } else {
        const plan = planRepairs(...(await readGears(db)));
        const { repairs, manual } = plan;
        console.log(`To repair: ${repairs.length}, manual: ${manual.length}`);
        for (const line of toPreview(plan)) console.log(`  ${line}`);
        if (options.out) {
            saveJson(options.out, { project, repairs, manual });
            console.log(`Details written to ${options.out}`);
        }
        if (!options.apply) {
            console.log('Preview only, nothing was changed');
        } else if (repairs.length !== Number(options.expect)) {
            throw new Error(
                `Expected ${options.expect} repairs, found ${repairs.length}: nothing was changed`,
            );
        } else {
            // before the first write
            saveJson(options.backup, { project, repairs });
            console.log(`Backup written to ${options.backup}`);
            await writeAll(db, repairs);
        }
    }
} catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
}
