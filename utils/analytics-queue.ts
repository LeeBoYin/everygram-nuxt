// The queue of usage events: sessions, batches and retries. Pure, without
// Firebase or the DOM, so the unit tests can load it directly.

export const SESSION_IDLE_MS = 30 * 60 * 1000;
export const SESSION_MAX_MS = 24 * 60 * 60 * 1000;
export const EVENT_MAX_AGE_MS = 60 * 60 * 1000;
export const BATCH_MAX_EVENTS = 20; // the limit of `recordEvents`
export const QUEUE_MAX_EVENTS = 100;
export const RETRY_DELAY_MS = 5000;

export type AnalyticsSession = {
    id: string;
    startedAt: number;
    lastActivityAt: number;
    platform: AnalyticsPlatform;
    referrer: AnalyticsReferrer;
};

export type QueuedEvent = {
    name: string;
    params?: Record<string, string>;
    at: number;
    session: AnalyticsSession;
    /** Set for a performance number, which is sent apart from the events */
    metric?: PerformanceSample;
};

export type PendingBatch = {
    batchId: string; // kept when it is sent again, so it never counts twice
    session: AnalyticsSession;
    events: QueuedEvent[];
};

export type SendTokens = { appCheckToken: string; idToken?: string };

/** The session of an activity at `now`: the same one, or a new one. */
export const touchSession = (
    session: AnalyticsSession | null,
    now: number,
    create: {
        id: () => string;
        platform: () => AnalyticsPlatform;
        referrer: () => AnalyticsReferrer;
    },
): AnalyticsSession => {
    if (
        session &&
        now - session.lastActivityAt < SESSION_IDLE_MS &&
        now - session.startedAt < SESSION_MAX_MS
    ) {
        return { ...session, lastActivityAt: now };
    }
    return {
        id: create.id(),
        startedAt: now,
        lastActivityAt: now,
        platform: create.platform(),
        // a session renewed in the same tab did not come from anywhere
        referrer: session ? 'internal' : create.referrer(),
    };
};

export const createEventQueue = (createId: () => string) => {
    let events: QueuedEvent[] = [];
    return {
        get size() {
            return events.length;
        },
        add(event: QueuedEvent) {
            events.push(event);
            // the oldest ones are dropped
            events = events.slice(-QUEUE_MAX_EVENTS);
        },
        /** Empties the queue. A batch holds events of one session only. */
        takeBatches(now: number): PendingBatch[] {
            const batches: PendingBatch[] = [];
            for (const event of events) {
                if (now - event.at > EVENT_MAX_AGE_MS) continue;
                const last = batches.at(-1);
                if (
                    last &&
                    last.session.id === event.session.id &&
                    last.events.length < BATCH_MAX_EVENTS
                ) {
                    last.events.push(event);
                } else {
                    batches.push({
                        batchId: createId(),
                        session: event.session,
                        events: [event],
                    });
                }
            }
            events = [];
            return batches;
        },
    };
};

// ages instead of times, so a wrong device clock does not matter
const toAge = (now: number, time: number, max: number) =>
    Math.min(Math.max(now - time, 0), max);

/** `null` when every event is too old to be sent. */
export const toRequestBody = (
    { batchId, session, events }: PendingBatch,
    now: number,
    tokens: SendTokens,
    appVersion = 'unknown',
): EventBatchRequest | null => {
    const recent = events.filter(({ at }) => now - at <= EVENT_MAX_AGE_MS);
    if (!recent.length) return null;
    const metrics = recent.flatMap(({ metric, at }) =>
        metric ? [{ ...metric, ageMs: toAge(now, at, EVENT_MAX_AGE_MS) }] : [],
    );
    return {
        batchId,
        sessionId: session.id,
        sessionAgeMs: toAge(now, session.startedAt, SESSION_MAX_MS),
        ...tokens,
        platform: session.platform,
        referrer: session.referrer,
        events: recent
            .filter(({ metric }) => !metric)
            .map(({ name, at, params }) => ({
                name,
                ageMs: toAge(now, at, EVENT_MAX_AGE_MS),
                ...(params && { params }),
            })),
        ...(metrics.length > 0 && { metrics }),
        appVersion,
    };
};

/**
 * Sends a batch, and once more after a network error, 429, 5xx or an expired
 * token. Never throws: a batch which can't be sent is dropped.
 */
export const sendBatch = async (
    batch: PendingBatch,
    {
        tokens,
        refreshTokens,
        post,
        wait,
        now,
        appVersion,
    }: {
        tokens: SendTokens;
        appVersion?: string;
        refreshTokens: () => Promise<SendTokens | null>;
        /** Resolves with the status, rejects on a network error */
        post: (body: string) => Promise<number>;
        wait: (ms: number) => Promise<unknown>;
        now: () => number;
    },
): Promise<void> => {
    let current: SendTokens | null = tokens;
    for (let attempt = 0; attempt < 2 && current; attempt++) {
        const body = toRequestBody(batch, now(), current, appVersion);
        if (!body) return;
        const status = await post(JSON.stringify(body)).catch(() => 0);
        const isRetryable = status === 0 || status === 429 || status >= 500;
        if (status !== 401 && !isRetryable) return;
        if (attempt > 0) return;
        if (status === 401) current = await refreshTokens();
        else await wait(RETRY_DELAY_MS);
    }
};
