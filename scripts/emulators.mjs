// Runs the emulators with the `demo-everygram` project, which can't reach any
// real Firebase resource. A throwaway service account is used for the functions,
// so no real key is needed (and a real one, if present, is never loaded).
//
//   node scripts/emulators.mjs             start and keep data between runs
//   node scripts/emulators.mjs "<command>" run a command against fresh emulators
import { spawn } from 'node:child_process';
import { generateKeyPairSync } from 'node:crypto';
import {
    copyFileSync,
    existsSync,
    readFileSync,
    rmSync,
    writeFileSync,
} from 'node:fs';
import { fileURLToPath } from 'node:url';

const PROJECT_ID = 'demo-everygram';
const KEY_FILE = 'everygram-firebase-adminsdk.json';
const DATA_DIR = '.emulator-data';
// fake values for the secrets the emulated functions can't run without
const LOCAL_SECRETS = { ANALYTICS_HASH_KEY: 'local-test-key' };

const root = fileURLToPath(new URL('../', import.meta.url));
const srcKey = `${root}functions/src/${KEY_FILE}`;
const libKey = `${root}functions/lib/${KEY_FILE}`;
const secretFile = `${root}functions/.secret.local`;
const command = process.argv[2];

const createFakeKey = () =>
    JSON.stringify({
        type: 'service_account',
        project_id: PROJECT_ID,
        client_email: `test@${PROJECT_ID}.iam.gserviceaccount.com`,
        private_key: generateKeyPairSync('rsa', {
            modulusLength: 2048,
            privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
            publicKeyEncoding: { type: 'spki', format: 'pem' },
        }).privateKey,
    });

let child;
let isStopping = false;
// stay alive on signals so the cleanup below still runs
// (Ctrl-C already reaches the child, SIGTERM has to be forwarded)
process.on('SIGINT', () => {
    isStopping = true;
});
process.on('SIGTERM', () => {
    isStopping = true;
    child?.kill('SIGINT');
});

const run = (file, args) =>
    new Promise((resolve) => {
        child = spawn(file, args, { cwd: root, stdio: 'inherit' });
        child.on('error', (error) => {
            console.error(error);
            resolve(1);
        });
        child.on('exit', (code) => resolve(code ?? 1));
    });

// the build imports the key file, so it must exist
// a leftover throwaway key (the process was killed) counts as ours
const isOwnSrcKey =
    !existsSync(srcKey) ||
    JSON.parse(readFileSync(srcKey, 'utf8')).project_id === PROJECT_ID;

// adds the fake values missing from `.secret.local`, the file is restored after
const ownSecrets = existsSync(secretFile)
    ? readFileSync(secretFile, 'utf8')
    : null;
const missingSecrets = Object.entries(LOCAL_SECRETS)
    .filter(([name]) => !new RegExp(`^${name}=`, 'm').test(ownSecrets ?? ''))
    .map(([name, value]) => `${name}=${value}\n`)
    .join('');

const emulatorArgs = command
    ? ['emulators:exec', '--only', 'auth,functions,firestore,storage']
    : [
          'emulators:start',
          '--only',
          'auth,functions,firestore,storage',
          `--export-on-exit=${DATA_DIR}`,
          ...(existsSync(`${root}${DATA_DIR}`) ? [`--import=${DATA_DIR}`] : []),
      ];

try {
    if (isOwnSrcKey) {
        writeFileSync(srcKey, createFakeKey());
    }
    if (missingSecrets) {
        const prefix = ownSecrets ? `${ownSecrets.replace(/\n?$/, '\n')}` : '';
        writeFileSync(secretFile, `${prefix}${missingSecrets}`);
    }
    for (const [dir, script] of [
        ['functions', 'build'],
        ['functions-vision', 'models'],
        ['functions-vision', 'build'],
    ]) {
        process.exitCode = await run('npm', ['--prefix', dir, 'run', script]);
        if (process.exitCode !== 0 || isStopping) break;
    }
    if (process.exitCode === 0 && !isStopping) {
        writeFileSync(libKey, createFakeKey());
        process.exitCode = await run('firebase', [
            ...emulatorArgs,
            '--project',
            PROJECT_ID,
            ...(command ? [command] : []),
        ]);
    }
} finally {
    if (missingSecrets) {
        if (ownSecrets === null) {
            rmSync(secretFile, { force: true });
        } else {
            writeFileSync(secretFile, ownSecrets);
        }
    }
    // never leave the throwaway key behind
    rmSync(libKey, { force: true });
    if (isOwnSrcKey) {
        rmSync(srcKey, { force: true });
    } else if (existsSync(`${root}functions/lib`)) {
        copyFileSync(srcKey, libKey);
    }
}
