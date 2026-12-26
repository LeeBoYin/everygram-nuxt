// The daily performance numbers. Pure, without imports from this package, so
// the unit tests can load it directly.

// about 120 bytes each as JSON, a document takes 1 MiB
export const MAX_DAILY_ROWS = 5000;

type BatchInput = Pick<
    PerformanceBatch,
    'env' | 'platform' | 'appVersion' | 'samples'
>;

/** Keeps `max` items spread evenly, which hardly moves the percentiles. */
export const thinOut = <T>(items: T[], max: number): T[] =>
    items.length <= max
        ? items
        : Array.from(
              { length: max },
              (_, i) => items[Math.floor((i * items.length) / max)] as T,
          );

/** One entry per environment with data. */
export const computeDailyPerformance = (
    batches: BatchInput[],
    maxRows = MAX_DAILY_ROWS,
): { env: AnalyticsEnv; total: number; rows: PerformanceRow[] }[] => {
    const rowsOf = new Map<AnalyticsEnv, PerformanceRow[]>();
    for (const { env, platform, appVersion, samples } of batches) {
        const rows = rowsOf.get(env) ?? [];
        rowsOf.set(env, rows);
        for (const { name, value, page, load } of samples) {
            rows.push({
                name,
                value,
                page,
                load,
                platform,
                version: appVersion,
            });
        }
    }
    return [...rowsOf].map(([env, rows]) => ({
        env,
        total: rows.length,
        rows: thinOut(rows, maxRows),
    }));
};
