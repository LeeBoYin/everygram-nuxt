import { getAppCheck } from 'firebase-admin/app-check';
import { getAuth } from 'firebase-admin/auth';
import { Timestamp, getFirestore } from 'firebase-admin/firestore';
import { defineSecret } from 'firebase-functions/params';
import { onRequest } from 'firebase-functions/v2/https';
import {
    ANALYTICS_EVENT_DEFINITIONS,
    ANALYTICS_PLATFORMS,
    ANALYTICS_REFERRERS,
    PERFORMANCE_LOADS,
    PERFORMANCE_METRICS,
    PERFORMANCE_PAGES,
} from '../shared/analytics-schema';
import {
    AnalyticsSchema,
    MAX_BODY_BYTES,
    PerformanceSchema,
    UNKNOWN_VERSION,
    createRateLimiter,
    filterEvents,
    filterMetrics,
    parseEventBatch,
    resolveEnv,
    toEventTime,
    toMemberKey,
} from './parse-event-batch';

const ANALYTICS_HASH_KEY = defineSecret('ANALYTICS_HASH_KEY');

const HOUR_MS = 60 * 60 * 1000;
const RETENTION_MS = 90 * 24 * 60 * 60 * 1000;
const FIRESTORE_ALREADY_EXISTS = 6;

const SCHEMA: AnalyticsSchema = {
    events: ANALYTICS_EVENT_DEFINITIONS,
    platforms: ANALYTICS_PLATFORMS,
    referrers: ANALYTICS_REFERRERS,
};

const PERFORMANCE_SCHEMA: PerformanceSchema = {
    metrics: PERFORMANCE_METRICS,
    pages: PERFORMANCE_PAGES,
    loads: PERFORMANCE_LOADS,
};

// best effort only, it resets with the instance. App Check and `maxInstances`
// are the real protection, and `consumeRateLimit` would cost a read and a write
const isWithinRateLimit = createRateLimiter({
    maxRequests: 60,
    windowMs: 60 * 1000,
});

const isEmulator = () => process.env.FUNCTIONS_EMULATOR === 'true';

// never log the token, the uid, the IP or the body, only the kind of error
const toErrorCode = (error: unknown) =>
    (error as { code?: unknown } | null)?.code ?? 'unknown';

const verifyAppCheck = async (token: string): Promise<boolean> => {
    if (!token) return false;
    // fake tokens can't be verified, the callables only decode them in the
    // emulator too
    if (isEmulator()) return token.split('.').length === 3;
    try {
        await getAppCheck().verifyToken(token);
        return true;
    } catch (error) {
        console.warn('recordEvents rejected App Check', toErrorCode(error));
        return false;
    }
};

/**
 * Collects the usage events of the app. An `onRequest` function, as
 * `sendBeacon` can't set headers: the tokens are in the body.
 */
export const recordEvents = onRequest(
    {
        region: 'asia-northeast1',
        // a flood should drop events rather than raise the bill
        maxInstances: 2,
        concurrency: 80,
        memory: '256MiB',
        timeoutSeconds: 10,
        secrets: [ANALYTICS_HASH_KEY],
    },
    async (request, response) => {
        const end = (status: number) => {
            response.status(status).end();
        };
        if (request.method !== 'POST') return end(405);

        const origin = request.get('origin');
        const env = resolveEnv(origin, isEmulator());
        if (!env) return end(403);
        response.set('Access-Control-Allow-Origin', origin);
        response.set('Vary', 'Origin');

        if (request.get('sec-gpc') === '1') return end(204);

        const body = request.rawBody;
        if (body && body.length > MAX_BODY_BYTES) return end(413);

        // the last address is added by Google, the ones before it are sent by
        // the client and can be made up
        const ip =
            request.get('x-forwarded-for')?.split(',').pop()?.trim() ??
            request.ip ??
            '';
        const receivedAt = Date.now();
        if (!isWithinRateLimit(ip, receivedAt)) return end(429);

        const batch = parseEventBatch(body?.toString('utf8') ?? '', SCHEMA);
        if (!batch) return end(400);

        if (!(await verifyAppCheck(batch.appCheckToken))) return end(401);

        let uid: string | undefined;
        let isAdmin = false;
        if (batch.idToken !== undefined) {
            try {
                const token = await getAuth().verifyIdToken(batch.idToken);
                uid = token.uid;
                isAdmin = Boolean(token.adminRole);
            } catch (error) {
                // counting it as a guest would get the numbers wrong
                console.warn(
                    'recordEvents rejected ID token',
                    toErrorCode(error),
                );
                return end(401);
            }
        }

        const events = filterEvents(batch.events, SCHEMA);
        const droppedCount = batch.events.length - events.length;
        if (droppedCount > 0) {
            console.warn('recordEvents dropped events', { droppedCount });
        }
        // on the test site there is hardly anybody but admins
        const samples =
            isAdmin && env === 'production'
                ? []
                : filterMetrics(batch.metrics, PERFORMANCE_SCHEMA);
        if (events.length === 0 && samples.length === 0) return end(204);

        // an admin's batch is stored empty, so the daily statistics can also
        // leave out what the session did before signing in
        const stored: AnalyticsBatch = {
            env,
            sessionId: batch.sessionId,
            sessionStartedAt: Timestamp.fromDate(
                toEventTime(receivedAt, batch.sessionAgeMs),
            ),
            ...(isAdmin
                ? { isExcluded: true as const }
                : uid && {
                      memberKey: toMemberKey(uid, ANALYTICS_HASH_KEY.value()),
                  }),
            platform: batch.platform,
            referrer: batch.referrer,
            ...(batch.appVersion !== UNKNOWN_VERSION && {
                appVersion: batch.appVersion,
            }),
            events: isAdmin
                ? []
                : events.map(({ name, ageMs, params }) => ({
                      name,
                      at: Timestamp.fromDate(toEventTime(receivedAt, ageMs)),
                      ...(params && { params }),
                  })),
            receivedAt: Timestamp.fromMillis(receivedAt),
            expireAt: Timestamp.fromMillis(receivedAt + RETENTION_MS),
        };

        const receivedHour = receivedAt - (receivedAt % HOUR_MS);
        const storedPerformance: PerformanceBatch = {
            env,
            platform: batch.platform,
            appVersion: batch.appVersion,
            samples,
            // only the hour: the exact time would lead to the member
            receivedAt: Timestamp.fromMillis(receivedHour),
            expireAt: Timestamp.fromMillis(receivedHour + RETENTION_MS),
        };

        try {
            // `create` fails for a batch which was sent before, so sending one
            // again never counts twice
            const db = getFirestore();
            const writes = db.batch();
            if (events.length > 0) {
                writes.create(
                    db.collection('analyticsBatches').doc(batch.batchId),
                    stored,
                );
            }
            if (samples.length > 0) {
                writes.create(
                    db
                        .collection('performanceBatches')
                        // the same for a batch which is sent again
                        .doc(
                            toMemberKey(
                                batch.batchId,
                                ANALYTICS_HASH_KEY.value(),
                            ),
                        ),
                    storedPerformance,
                );
            }
            await writes.commit();
        } catch (error) {
            if (toErrorCode(error) !== FIRESTORE_ALREADY_EXISTS) {
                console.error(
                    'recordEvents failed to write',
                    toErrorCode(error),
                );
                return end(500);
            }
        }
        return end(204);
    },
);
