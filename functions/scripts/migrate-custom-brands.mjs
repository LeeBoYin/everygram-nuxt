// 將符合內建品牌清單（或明確指定對應表）的自訂品牌遷移為內建 brand.key。
// 預設為 dry-run 預覽模式，必須明確加上 `--apply` 才會實際寫入 Firestore。
// 寫入時會以 transaction 同步更新 `gear/{id}` 與 `userGears/{ownerUid}.gears.{id}`，
// 且不更動 gear.updated 時間戳；`onGearUpdated` 會自動同步公開行程的 tripShare。
//
// 用法：
//   npm --prefix functions run migrate:brands
//   npm --prefix functions run migrate:brands -- --map "ze0g gear=zero-g-gear"
//   npm --prefix functions run migrate:brands -- --apply --map "ze0g gear=zero-g-gear" --log-file ./brand-migration-log.json
import { readFileSync, writeFileSync } from 'node:fs';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import {
    parseManualMappings,
    planCustomBrandMigrations,
} from './migrate-custom-brands-lib.mjs';

const USAGE = `Usage:
  npm --prefix functions run migrate:brands -- [options]

Options:
  --apply                 Apply updates to Firestore (default: dry-run preview)
  --map "from=to"         Explicit manual mapping from custom brand to built-in key (repeatable)
  --map-file <path>       JSON file of { "custom name": "brand-key" } manual mappings
  --limit <n>             Max number of gear docs to update in --apply mode
  --concurrency <n>       Max concurrent Firestore transactions (default: 5)
  --log-file <path>       Write applied/skipped/failed migration log JSON to file
  --unmatched-limit <n>   Number of top unmatched custom brands to show (default: 30)
  --help                  Show this help message
`;

const parseArgs = (argv) => {
    const options = {
        apply: false,
        mapArgs: [],
        mapFile: null,
        limit: null,
        concurrency: 5,
        logFile: null,
        unmatchedLimit: 30,
        help: false,
    };

    for (let i = 0; i < argv.length; i += 1) {
        const arg = argv[i];
        switch (arg) {
            case '--apply':
                options.apply = true;
                break;
            case '--map':
                options.mapArgs.push(argv[++i] ?? '');
                break;
            case '--map-file':
                options.mapFile = argv[++i] ?? null;
                break;
            case '--limit':
                options.limit = Number.parseInt(argv[++i] ?? '', 10);
                if (!Number.isInteger(options.limit) || options.limit <= 0) {
                    throw new Error('--limit must be a positive integer');
                }
                break;
            case '--concurrency':
                options.concurrency = Number.parseInt(argv[++i] ?? '', 10);
                if (
                    !Number.isInteger(options.concurrency) ||
                    options.concurrency <= 0
                ) {
                    throw new Error('--concurrency must be a positive integer');
                }
                break;
            case '--log-file':
                options.logFile = argv[++i] ?? null;
                break;
            case '--unmatched-limit':
                options.unmatchedLimit = Number.parseInt(argv[++i] ?? '', 10);
                if (
                    !Number.isInteger(options.unmatchedLimit) ||
                    options.unmatchedLimit < 0
                ) {
                    throw new Error(
                        '--unmatched-limit must be a non-negative integer',
                    );
                }
                break;
            case '--help':
            case '-h':
                options.help = true;
                break;
            default:
                throw new Error(`Unknown option: ${arg}`);
        }
    }

    return options;
};

const runWithConcurrency = async (items, concurrency, worker) => {
    const results = new Array(items.length);
    let nextIndex = 0;

    const runWorker = async () => {
        while (nextIndex < items.length) {
            const current = nextIndex;
            nextIndex += 1;
            results[current] = await worker(items[current], current);
        }
    };

    const workers = Array.from(
        { length: Math.min(concurrency, items.length) },
        () => runWorker(),
    );
    await Promise.all(workers);
    return results;
};

const initFirebase = () => {
    if (process.env.FIRESTORE_EMULATOR_HOST) {
        const projectId = process.env.GCLOUD_PROJECT || 'demo-everygram';
        initializeApp({ projectId });
        return `${projectId} (emulator: ${process.env.FIRESTORE_EMULATOR_HOST})`;
    }
    const serviceAccount = JSON.parse(
        readFileSync(
            new URL('../src/everygram-firebase-adminsdk.json', import.meta.url),
            'utf8',
        ),
    );
    initializeApp({ credential: cert(serviceAccount) });
    return serviceAccount.project_id;
};

try {
    const options = parseArgs(process.argv.slice(2));
    if (options.help) {
        console.log(USAGE);
        process.exit(0);
    }

    const mapObject = options.mapFile
        ? JSON.parse(readFileSync(options.mapFile, 'utf8'))
        : {};
    const manualMappings = parseManualMappings(options.mapArgs, mapObject);

    const projectLabel = initFirebase();
    const db = getFirestore();

    console.log(`Project: ${projectLabel}`);
    console.log(
        `Mode: ${options.apply ? 'APPLY (writing changes)' : 'DRY RUN (read-only preview)'}`,
    );

    const snapshot = await db.collection('gear').select('brand', 'role').get();
    const gearDocs = snapshot.docs.map((doc) => ({
        id: doc.id,
        data: doc.data(),
    }));

    const plan = planCustomBrandMigrations(gearDocs, manualMappings);
    const { stats, summary, unmatched } = plan;

    console.log('\n=== Scan Summary ===');
    console.log(`  Total gears scanned:       ${stats.totalScanned}`);
    console.log(`  Gears with custom brand:   ${stats.customBrandCount}`);
    console.log(
        `  Matched to built-in brand: ${stats.matchedCount} (auto: ${stats.autoMatchedCount}, manual: ${stats.manualMatchedCount})`,
    );
    console.log(`  Remaining unmatched:       ${stats.unmatchedCount}`);
    if (stats.missingOwnerCount > 0) {
        console.log(
            `  Note: ${stats.missingOwnerCount} matched gear(s) have no owner in role (will only update gear doc).`,
        );
    }

    if (summary.length > 0) {
        console.log('\n=== Planned Brand Migrations ===');
        for (const group of summary) {
            const variants =
                group.rawVariants.length > 1
                    ? ` [variants: ${group.rawVariants.join(', ')}]`
                    : '';
            console.log(
                `  [${group.source}] "${group.fromDisplay}" -> ${group.toKey} (${group.toName}) : ${group.count} gear(s)${variants}`,
            );
        }
    } else {
        console.log('\nNo custom brands matched for migration.');
    }

    if (options.unmatchedLimit > 0 && unmatched.length > 0) {
        console.log(
            `\n=== Top ${Math.min(options.unmatchedLimit, unmatched.length)} Unmatched Custom Brands ===`,
        );
        for (const item of unmatched.slice(0, options.unmatchedLimit)) {
            console.log(`  "${item.custom}" : ${item.count} gear(s)`);
        }
    }

    if (!options.apply) {
        console.log(
            '\nDry run complete. Re-run with `--apply` to execute these updates.',
        );
        process.exit(0);
    }

    const targets = options.limit
        ? plan.migrations.slice(0, options.limit)
        : plan.migrations;

    if (targets.length === 0) {
        console.log('\nNothing to apply.');
        process.exit(0);
    }

    console.log(
        `\nApplying ${targets.length} migration(s) with concurrency ${options.concurrency}...`,
    );

    const results = await runWithConcurrency(
        targets,
        options.concurrency,
        async (item) => {
            const gearRef = db.collection('gear').doc(item.gearId);
            const userGearsRef = item.ownerUid
                ? db.collection('userGears').doc(item.ownerUid)
                : null;

            try {
                const outcome = await db.runTransaction(async (transaction) => {
                    const gearSnap = await transaction.get(gearRef);
                    const userGearsSnap = userGearsRef
                        ? await transaction.get(userGearsRef)
                        : null;

                    if (!gearSnap.exists) {
                        return { status: 'skipped-missing' };
                    }
                    const currentBrand = gearSnap.data()?.brand;
                    if (
                        currentBrand?.key ||
                        currentBrand?.custom !== item.fromCustom
                    ) {
                        return { status: 'skipped-changed' };
                    }

                    const newBrand = { key: item.toKey };
                    transaction.update(gearRef, { brand: newBrand });

                    let updatedUserGears = false;
                    if (
                        userGearsRef &&
                        userGearsSnap?.exists &&
                        userGearsSnap.data()?.gears?.[item.gearId]
                    ) {
                        transaction.update(userGearsRef, {
                            [`gears.${item.gearId}.brand`]: newBrand,
                        });
                        updatedUserGears = true;
                    }

                    return { status: 'applied', updatedUserGears };
                });

                return { ...item, ...outcome };
            } catch (error) {
                return {
                    ...item,
                    status: 'failed',
                    error:
                        error instanceof Error ? error.message : String(error),
                };
            }
        },
    );

    const applied = results.filter((r) => r.status === 'applied');
    const skipped = results.filter((r) => r.status.startsWith('skipped'));
    const failed = results.filter((r) => r.status === 'failed');

    console.log('\n=== Apply Summary ===');
    console.log(`  Applied: ${applied.length}`);
    console.log(`  Skipped: ${skipped.length}`);
    console.log(`  Failed:  ${failed.length}`);
    for (const item of failed.slice(0, 10)) {
        console.error(
            `  [FAILED] gear/${item.gearId} ("${item.fromCustom}" -> ${item.toKey}): ${item.error}`,
        );
    }

    if (options.logFile) {
        const payload = {
            executedAt: new Date().toISOString(),
            project: projectLabel,
            summary: {
                applied: applied.length,
                skipped: skipped.length,
                failed: failed.length,
            },
            applied,
            skipped,
            failed,
        };
        writeFileSync(options.logFile, `${JSON.stringify(payload, null, 2)}\n`);
        console.log(`\nMigration log written to ${options.logFile}`);
    }

    console.log(
        '\nDone. You can refresh Admin Stats in the admin dashboard to see updated brand rankings.',
    );
    if (failed.length > 0) {
        process.exit(1);
    }
} catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
}
