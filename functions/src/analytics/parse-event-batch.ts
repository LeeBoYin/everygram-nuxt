// Checks and filters what `recordEvents` receives. Pure, without imports from
// this package, so the unit tests can load it directly.
import { createHmac } from 'node:crypto';

export const MAX_BODY_BYTES = 32 * 1024;
export const MAX_EVENTS = 20;
export const MAX_EVENT_AGE_MS = 60 * 60 * 1000; // 1 hour
export const MAX_SESSION_AGE_MS = 24 * 60 * 60 * 1000;

export const UNKNOWN_VERSION = 'unknown';
const VERSION_PATTERN = /^[0-9a-f]{7}$/;
const UUID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STAGING_ORIGIN_PATTERN =
    /^https:\/\/([a-z0-9-]+--)?everygram\.netlify\.app$/;
const LOCAL_ORIGIN_PATTERN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

export type AnalyticsSchema = {
    events: Record<string, AnalyticsEventDefinition>;
    platforms: readonly string[];
    referrers: readonly string[];
};

export type ParsedEvent = {
    name: string;
    ageMs: number;
    params: Record<string, unknown>; // not filtered yet
};

export type PerformanceSchema = {
    metrics: Record<string, PerformanceMetricDefinition>;
    pages: readonly string[];
    loads: readonly string[];
};

export type ParsedEventBatch = {
    batchId: string;
    sessionId: string;
    sessionAgeMs: number;
    appCheckToken: string; // empty if missing
    idToken?: string;
    platform: AnalyticsPlatform;
    referrer: AnalyticsReferrer;
    events: ParsedEvent[];
    metrics: unknown[]; // not checked yet
    appVersion: string;
};

export type FilteredEvent = {
    name: string;
    ageMs: number;
    params?: Record<string, string>;
};

/** `null` if the origin is not allowed. */
export const resolveEnv = (
    origin: string | undefined,
    isEmulator: boolean,
): AnalyticsEnv | null => {
    if (!origin) return null;
    if (origin === 'https://everygram.app') return 'production';
    if (STAGING_ORIGIN_PATTERN.test(origin)) return 'staging';
    // counts as production, so the whole flow can be tried locally
    return isEmulator && LOCAL_ORIGIN_PATTERN.test(origin)
        ? 'production'
        : null;
};

const isObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

const isAge = (value: unknown, max: number): value is number =>
    typeof value === 'number' && value >= 0 && value <= max;

const isUuid = (value: unknown): value is string =>
    typeof value === 'string' && UUID_PATTERN.test(value);

const parseEvent = (value: unknown): ParsedEvent | null => {
    if (!isObject(value)) return null;
    const { name, ageMs, params = {} } = value;
    if (typeof name !== 'string' || !isAge(ageMs, MAX_EVENT_AGE_MS)) {
        return null;
    }
    return isObject(params) ? { name, ageMs, params } : null;
};

/** `null` if the format of the request body is wrong. */
export const parseEventBatch = (
    body: string,
    schema: AnalyticsSchema,
): ParsedEventBatch | null => {
    let data: unknown;
    try {
        data = JSON.parse(body);
    } catch {
        return null;
    }
    if (!isObject(data)) return null;
    const {
        batchId,
        sessionId,
        sessionAgeMs,
        appCheckToken,
        idToken,
        platform,
        referrer,
        events,
        metrics = [],
        appVersion,
    } = data;
    if (
        !isUuid(batchId) ||
        !isUuid(sessionId) ||
        !isAge(sessionAgeMs, MAX_SESSION_AGE_MS) ||
        !schema.platforms.includes(platform as string) ||
        !schema.referrers.includes(referrer as string) ||
        (idToken != null && typeof idToken !== 'string') ||
        !Array.isArray(events) ||
        !Array.isArray(metrics) ||
        events.length + metrics.length === 0 ||
        events.length + metrics.length > MAX_EVENTS
    ) {
        return null;
    }
    const parsed = events.map(parseEvent);
    if (parsed.some((event) => !event)) return null;

    return {
        batchId,
        sessionId,
        sessionAgeMs,
        appCheckToken: typeof appCheckToken === 'string' ? appCheckToken : '',
        ...(typeof idToken === 'string' && { idToken }),
        platform: platform as AnalyticsPlatform,
        referrer: referrer as AnalyticsReferrer,
        events: parsed as ParsedEvent[],
        metrics,
        appVersion:
            typeof appVersion === 'string' && VERSION_PATTERN.test(appVersion)
                ? appVersion
                : UNKNOWN_VERSION,
    };
};

/**
 * Drops unknown events, and unknown params or values of the known ones.
 * `Object.hasOwn` so names like `constructor` don't count as known.
 */
export const filterEvents = (
    events: ParsedEvent[],
    schema: AnalyticsSchema,
): FilteredEvent[] =>
    events.flatMap(({ name, ageMs, params }) => {
        const definition = Object.hasOwn(schema.events, name)
            ? schema.events[name]
            : undefined;
        if (!definition) return [];
        const allowed = definition.params ?? {};
        const kept = Object.entries(params).filter(
            (entry): entry is [string, string] =>
                Object.hasOwn(allowed, entry[0]) &&
                !!allowed[entry[0]]?.includes(entry[1] as string),
        );
        return [
            {
                name,
                ageMs,
                ...(kept.length > 0 && { params: Object.fromEntries(kept) }),
            },
        ];
    });

/** Drops unknown metrics, pages and loads, and impossible values. */
export const filterMetrics = (
    metrics: unknown[],
    { metrics: definitions, pages, loads }: PerformanceSchema,
): PerformanceSample[] =>
    metrics.flatMap((metric) => {
        if (!isObject(metric)) return [];
        const { name, value, page, load } = metric;
        const definition =
            typeof name === 'string' && Object.hasOwn(definitions, name)
                ? definitions[name]
                : undefined;
        if (
            !definition ||
            !isAge(value, definition.max) ||
            !pages.includes(page as string) ||
            !loads.includes(load as string)
        ) {
            return [];
        }
        return [
            {
                name: name as PerformanceMetricName,
                value,
                page: page as string,
                load: load as PerformanceLoad,
            },
        ];
    });

// the server decides the time, so a wrong device clock does not matter
export const toEventTime = (receivedAt: number, ageMs: number): Date =>
    new Date(receivedAt - ageMs);

// pseudonymous, not anonymous: the key and the list of uids undo it
export const toMemberKey = (uid: string, secret: string): string =>
    createHmac('sha256', secret).update(uid).digest('base64url').slice(0, 16);

/** Sliding window per key, in the memory of one instance only. */
export const createRateLimiter = ({
    maxRequests,
    windowMs,
    maxKeys = 10_000,
}: {
    maxRequests: number;
    windowMs: number;
    maxKeys?: number;
}) => {
    const windows = new Map<string, number[]>();
    return (key: string, now: number): boolean => {
        const recent = (windows.get(key) ?? []).filter(
            (time) => now - time < windowMs,
        );
        const isAllowed = recent.length < maxRequests;
        if (isAllowed) recent.push(now);
        // bounds the memory, forgetting the counts is fine
        if (!windows.has(key) && windows.size >= maxKeys) windows.clear();
        windows.set(key, recent);
        return isAllowed;
    };
};
