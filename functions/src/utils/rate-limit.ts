import { getFirestore } from 'firebase-admin/firestore';

export type RateLimitOptions = {
    key: string;
    maxRequests: number;
    windowMs: number;
    now?: number;
};

// Pure helper for sliding-window filtering; exported for unit testing.
export const evaluateRateLimitWindow = (
    timestamps: unknown,
    {
        maxRequests,
        windowMs,
        now,
    }: Omit<RateLimitOptions, 'key'> & { now: number },
): { allowed: boolean; nextTimestamps: number[] } => {
    const valid = Array.isArray(timestamps)
        ? timestamps.filter(
              (ts): ts is number =>
                  typeof ts === 'number' &&
                  Number.isFinite(ts) &&
                  now - ts < windowMs &&
                  ts <= now + 60_000,
          )
        : [];
    if (valid.length >= maxRequests) {
        return { allowed: false, nextTimestamps: valid };
    }
    return { allowed: true, nextTimestamps: [...valid, now] };
};

// Admin-SDK-only sliding-window rate limiter backed by `rateLimits/{key}`.
// Clients cannot read or write `rateLimits` because Firestore denies unmatched
// collections by default.
export const consumeRateLimit = async ({
    key,
    maxRequests,
    windowMs,
    now = Date.now(),
}: RateLimitOptions): Promise<boolean> => {
    const db = getFirestore();
    const docRef = db.collection('rateLimits').doc(key);

    return db.runTransaction(async (transaction) => {
        const snap = await transaction.get(docRef);
        const { allowed, nextTimestamps } = evaluateRateLimitWindow(
            snap.data()?.timestamps,
            { maxRequests, windowMs, now },
        );
        if (!allowed) {
            return false;
        }
        transaction.set(docRef, {
            timestamps: nextTimestamps,
            updatedAt: now,
        });
        return true;
    });
};
