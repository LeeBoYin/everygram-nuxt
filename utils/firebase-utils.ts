import { getFirestore } from './firestore/lazy.ts';

const getFirestoreDB = () => getFirestore();

// Converts Firestore document data (which may contain class instances such as
// Timestamp) into plain JSON-serializable objects safe for Nuxt's SSR payload.
const toPlainData = (value: unknown): unknown => {
    if (value === null || typeof value !== 'object') {
        return value;
    }
    if (Array.isArray(value)) {
        return value.map(toPlainData);
    }
    const candidate = value as Record<string, unknown>;
    if (
        typeof candidate.seconds === 'number' &&
        typeof candidate.nanoseconds === 'number' &&
        typeof candidate.toMillis === 'function'
    ) {
        return {
            seconds: candidate.seconds,
            nanoseconds: candidate.nanoseconds,
        };
    }
    const result: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(candidate)) {
        if (entry !== undefined) {
            result[key] = toPlainData(entry);
        }
    }
    return result;
};

export default {
    getFirestoreDB,
    toPlainData,
};
