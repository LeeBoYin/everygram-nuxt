// 比對每件 `gear` 和擁有者 `userGears` 裡的副本是否一致。唯讀，不會修改資料。
// 畫面只印數量與欄位名，不印內容、使用者或裝備的 id。
//
// 用法：
//   npm --prefix functions run compare:gears                    模擬器（要先啟動）
//   npm --prefix functions run compare:gears -- --project <id>  正式專案，id 必須和金鑰相同
// 選項：
//   --out <path>  把有差異的 uid、gear id 和欄位名寫進 JSON 檔（不含內容）
//
// 結束代碼：0 完全一致，1 執行失敗，2 有差異
import { writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { getFirestore } from 'firebase-admin/firestore';
import { compareGears, toSummary } from './compare-gears-lib.mjs';
import { initFirebase, readGears } from './init-firebase.mjs';

try {
    const { values: options } = parseArgs({
        options: { project: { type: 'string' }, out: { type: 'string' } },
    });
    console.log(`Project: ${initFirebase(options.project)}`);

    const [gearDocs, userGearsDocs] = await readGears(getFirestore());
    const result = compareGears(gearDocs, userGearsDocs);
    console.log(JSON.stringify(toSummary(result), null, 2));
    if (options.out) {
        const { onlyInGear, onlyInUserGears, different, invalidRole } = result;
        writeFileSync(
            options.out,
            `${JSON.stringify({ onlyInGear, onlyInUserGears, different, invalidRole }, null, 2)}\n`,
        );
        console.log(`Written to ${options.out}`);
    }
    process.exitCode = result.isIdentical ? 0 : 2;
} catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
}
