import { readFileSync } from 'node:fs';
import { cert, initializeApp } from 'firebase-admin/app';

/**
 * Connects to the emulator, or to a real project only if it is named: `project`
 * has to be the one of the key. Returns what to show as the project.
 */
export const initFirebase = (project) => {
    if (process.env.FIRESTORE_EMULATOR_HOST) {
        if (project) {
            throw new Error(
                '--project can not be used with FIRESTORE_EMULATOR_HOST',
            );
        }
        const projectId = process.env.GCLOUD_PROJECT || 'demo-everygram';
        initializeApp({ projectId });
        return `${projectId} (emulator)`;
    }
    if (!project) {
        throw new Error(
            'FIRESTORE_EMULATOR_HOST is not set. To use a real project, name it with --project <id>',
        );
    }
    const serviceAccount = JSON.parse(
        readFileSync(
            new URL('../src/everygram-firebase-adminsdk.json', import.meta.url),
            'utf8',
        ),
    );
    if (serviceAccount.project_id !== project) {
        throw new Error(
            `The key is for "${serviceAccount.project_id}", not "${project}"`,
        );
    }
    initializeApp({ credential: cert(serviceAccount) });
    return project;
};

/** Both collections as of the same moment, or gears saved between the two reads
 * would look like differences */
export const readGears = (db) =>
    db.runTransaction(
        async (transaction) =>
            Promise.all(
                ['gear', 'userGears'].map(async (name) =>
                    (await transaction.get(db.collection(name))).docs.map(
                        (doc) => ({ id: doc.id, data: doc.data() }),
                    ),
                ),
            ),
        { readOnly: true },
    );
