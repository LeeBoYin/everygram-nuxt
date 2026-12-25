// calculations of the performance page (/admin/performance), which is in
// Traditional Chinese only. Pure, so the unit tests can load it directly.
import { formatAdminNumber } from './admin-format.ts';
import {
    PERFORMANCE_METRICS,
    PERFORMANCE_PAGES,
} from './constants/analytics-schema.ts';

export const ADMIN_PERFORMANCE_RANGES = [7, 28, 90] as const;
export type AdminPerformanceRange = (typeof ADMIN_PERFORMANCE_RANGES)[number];

// below this, a percentile says little
export const ADMIN_SMALL_SAMPLES = 30;

export const ADMIN_LOAD_LABELS: Record<PerformanceLoad, string> = {
    cold: '首次開啟',
    warm: '再次開啟',
    in_app: 'App 內換頁',
};
const PAGE_LABELS: Record<string, string> = {
    home: '首頁',
    'public-trips': '公開行程列表',
    'trip-share': '公開行程',
    gears: '裝備庫',
    trips: '行程列表',
    trip: '行程',
    packing: '打包',
    other: '其他頁面',
};
export const ADMIN_RATING_LABELS = {
    good: '良好',
    medium: '待改善',
    poor: '不佳',
} as const;
export type AdminRating = keyof typeof ADMIN_RATING_LABELS;

export const ADMIN_PERFORMANCE_METRICS = Object.entries(
    PERFORMANCE_METRICS,
).map(([key, { label }]) => ({ key: key as PerformanceMetricName, label }));

/** The value which 75% of the samples don't exceed */
export const toP75 = (values: number[]) =>
    values.length
        ? [...values].sort((a, b) => a - b)[
              Math.ceil(values.length * 0.75) - 1
          ]!
        : null;

export const toAdminRating = (
    name: PerformanceMetricName,
    value: number,
): AdminRating => {
    const { good, poor } = PERFORMANCE_METRICS[name];
    if (value <= good) return 'good';
    return value <= poor ? 'medium' : 'poor';
};

export const formatAdminMetric = (
    name: PerformanceMetricName,
    value: number | null,
) => {
    if (value === null) return '—';
    if (name === 'cls') return value.toFixed(2);
    return value >= 1000
        ? `${(value / 1000).toFixed(1)} 秒`
        : `${formatAdminNumber(Math.round(value))} 毫秒`;
};

export const summarizeMetric = (
    name: PerformanceMetricName,
    values: number[],
) => {
    const p75 = toP75(values);
    const goodCount = values.filter(
        (value) => value <= PERFORMANCE_METRICS[name].good,
    ).length;
    return {
        count: values.length,
        p75,
        rating: p75 === null ? null : toAdminRating(name, p75),
        goodRatio: values.length ? goodCount / values.length : null,
        isSmallSample: values.length < ADMIN_SMALL_SAMPLES,
    };
};
export type AdminMetricSummary = ReturnType<typeof summarizeMetric>;

export type AdminPerformanceFilter = {
    platform?: AnalyticsPlatform;
    load?: PerformanceLoad;
};
export type AdminPerformanceDay = { date: string; rows: PerformanceRow[] };

export const filterPerformanceDays = (
    days: AdminPerformanceDay[],
    { platform, load }: AdminPerformanceFilter,
): AdminPerformanceDay[] =>
    days.map(({ date, rows }) => ({
        date,
        rows: rows.filter(
            (row) =>
                (!platform || row.platform === platform) &&
                (!load || row.load === load),
        ),
    }));

const valuesOf = (rows: PerformanceRow[], name: PerformanceMetricName) =>
    rows.filter((row) => row.name === name).map(({ value }) => value);

export const toMetricRows = (days: AdminPerformanceDay[]) => {
    const rows = days.flatMap((day) => day.rows);
    return ADMIN_PERFORMANCE_METRICS.map(({ key, label }) => ({
        key,
        label,
        summary: summarizeMetric(key, valuesOf(rows, key)),
    }));
};

export const toPageRows = (
    days: AdminPerformanceDay[],
    name: PerformanceMetricName,
) => {
    const rows = days.flatMap((day) => day.rows);
    return PERFORMANCE_PAGES.map((page) => ({
        key: page,
        label: PAGE_LABELS[page] ?? page,
        summary: summarizeMetric(
            name,
            valuesOf(
                rows.filter((row) => row.page === page),
                name,
            ),
        ),
    })).filter(({ summary }) => summary.count > 0);
};

/** The version first seen last comes first. `days` are oldest first. */
export const toVersionRows = (
    days: AdminPerformanceDay[],
    name: PerformanceMetricName,
) => {
    const versions = new Map<string, { firstSeen: string; values: number[] }>();
    for (const { date, rows } of days) {
        for (const row of rows) {
            if (row.name !== name) continue;
            const version = versions.get(row.version) ?? {
                firstSeen: date,
                values: [],
            };
            version.values.push(row.value);
            versions.set(row.version, version);
        }
    }
    return [...versions]
        .map(([key, { firstSeen, values }]) => ({
            key,
            label: key === 'unknown' ? '未標示' : key,
            firstSeen,
            summary: summarizeMetric(name, values),
        }))
        .reverse();
};

/** The p75 of each day, `null` for a day without samples */
export const toTrend = (
    days: AdminPerformanceDay[],
    dates: string[],
    name: PerformanceMetricName,
) => {
    const rowsOf = new Map(days.map(({ date, rows }) => [date, rows]));
    return dates.map((date) => toP75(valuesOf(rowsOf.get(date) ?? [], name)));
};
