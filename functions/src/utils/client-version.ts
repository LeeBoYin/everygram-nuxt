import { HttpsError } from 'firebase-functions/v2/https';

/**
 * Stops calls of a frontend that is too old for this function, before anything
 * is written. `clientVersion` is `CLIENT_API_VERSION` of the frontend, which
 * shows the update prompt when it gets `client-outdated`.
 */
export const requireClientVersion = (data: unknown, minVersion: number) => {
    const version = (data as { clientVersion?: unknown } | null)?.clientVersion;
    if (typeof version !== 'number' || !(version >= minVersion)) {
        throw new HttpsError('failed-precondition', 'Client is outdated', {
            reason: 'client-outdated',
        });
    }
};
