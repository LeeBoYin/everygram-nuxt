// calculations of the event analytics page (/admin/events), which is in
// Traditional Chinese only. Pure, so the unit tests can load it directly.
import { formatAdminLabel } from './admin-format.ts';
import {
    ANALYTICS_EVENT_DEFINITIONS,
    ANALYTICS_FUNNELS,
    ANALYTICS_MODULE_LABELS,
    ANALYTICS_PLATFORMS,
    ANALYTICS_REFERRERS,
} from './constants/analytics-schema.ts';
import type { AnalyticsEventName } from './constants/analytics-schema.ts';

export const ADMIN_EVENT_RANGES = [7, 30, 90] as const;
export type AdminEventRange = (typeof ADMIN_EVENT_RANGES)[number];

// below these, a rate says little
export const ADMIN_SMALL_MEMBERS = 10;
export const ADMIN_SMALL_SESSIONS = 30;

export type AdminEventSortKey = 'count' | 'memberRate' | 'repeatRate';
export type AdminEventMetric = 'count' | 'members' | 'guestSessions';
export const ADMIN_EVENT_METRICS: { key: AdminEventMetric; label: string }[] = [
    { key: 'count', label: '次數' },
    { key: 'members', label: '會員' },
    { key: 'guestSessions', label: '訪客階段' },
];

export const ADMIN_PLATFORM_LABELS: Record<AnalyticsPlatform, string> = {
    desktop: '桌機',
    mobile: '手機／平板',
    pwa: '安裝的 App',
};
const REFERRER_LABELS: Record<AnalyticsReferrer, string> = {
    search: '搜尋引擎',
    social: '社群',
    other: '其他網站',
    direct: '直接進入',
    internal: '站內',
};

const EVENT_NOTES: Partial<Record<AnalyticsEventName, string>> = {
    install_pwa: '不含 iPhone／iPad',
};
const UNDERESTIMATE = '低估值：隔天才回來完成的人不會算進去';
const FUNNEL_NOTES: Record<string, string> = {
    acquisition: '只算沒登入過，或在這個階段註冊的工作階段',
    activation: UNDERESTIMATE,
    photo_tag: UNDERESTIMATE,
    packing: UNDERESTIMATE,
};

const definitions = Object.entries(ANALYTICS_EVENT_DEFINITIONS) as [
    AnalyticsEventName,
    AnalyticsEventDefinition,
][];

export const ADMIN_EVENT_MODULES = Object.entries(ANALYTICS_MODULE_LABELS).map(
    ([key, label]) => ({
        key: key as AnalyticsModule,
        label,
        events: definitions
            .filter(([, definition]) => definition.module === key)
            .map(([name, definition]) => ({ name, label: definition.label })),
    }),
);

export const getAdminEventLabel = (name: AnalyticsEventName) =>
    ANALYTICS_EVENT_DEFINITIONS[name].label;

// 'YYYY-MM-DD' moved by a number of days
export const shiftAdminDay = (day: string, offset: number) =>
    new Date(Date.parse(`${day}T00:00:00Z`) + offset * 86_400_000)
        .toISOString()
        .slice(0, 10);

// the `days` days ending on `latest`, oldest first
export const toAdminDays = (latest: string, days: number) =>
    Array.from({ length: days }, (_, index) =>
        shiftAdminDay(latest, index + 1 - days),
    );

const ratio = (part: number, total: number) => (total ? part / total : null);

export const formatAdminPercent = (value: number | null) =>
    value === null ? '—' : `${(value * 100).toFixed(1)}%`;

// compared with the period before: `null` when there is nothing to compare, as
// that period doesn't have statistics for all of its days
export type AdminChange = number | 'new' | null;

export const toAdminChange = (
    current: number,
    previous: number,
    previousDays: number,
    days: number,
): AdminChange => {
    if (previousDays < days) return null;
    if (!previous) return current > 0 ? 'new' : null;
    return (current - previous) / previous;
};

export const formatAdminEventChange = (change: AdminChange) => {
    if (change === null) return '—';
    if (change === 'new') return '新';
    return `${change > 0 ? '+' : ''}${(change * 100).toFixed(1)}%`;
};

export const buildAdminSummary = (
    period: AnalyticsPeriod,
    previous: AnalyticsPeriod | undefined,
    days: AdminEventRange,
) => {
    const change = (key: 'members' | 'guestSessions') =>
        toAdminChange(
            period.active[key],
            previous?.active[key] ?? 0,
            previous?.days ?? 0,
            days,
        );
    const sessions = ANALYTICS_PLATFORMS.reduce(
        (sum, platform) => sum + (period.sessionPlatforms[platform] ?? 0),
        0,
    );
    return {
        members: period.active.members,
        membersChange: change('members'),
        guestSessions: period.active.guestSessions,
        guestSessionsChange: change('guestSessions'),
        platforms: ANALYTICS_PLATFORMS.map((platform) => {
            const count = period.sessionPlatforms[platform] ?? 0;
            return {
                platform,
                label: ADMIN_PLATFORM_LABELS[platform],
                count,
                ratio: ratio(count, sessions),
            };
        }),
    };
};

// every event of the schema, also the ones which never happened
export const buildAdminEventRows = (
    period: AnalyticsPeriod,
    previous: AnalyticsPeriod | undefined,
    days: AdminEventRange,
) =>
    definitions.map(([name, definition]) => {
        const {
            count = 0,
            members = 0,
            repeatMembers = 0,
            guestSessions = 0,
        } = period.events[name] ?? {};
        // guests can't be recognized on another day
        const memberRate = definition.isGuestFacing
            ? null
            : ratio(members, period.active.members);
        const repeatRate =
            definition.isGuestFacing || definition.isOneTime
                ? null
                : ratio(repeatMembers, members);
        return {
            name,
            label: definition.label,
            note: EVENT_NOTES[name],
            module: definition.module,
            moduleLabel: ANALYTICS_MODULE_LABELS[definition.module],
            count,
            members,
            guestSessions,
            memberRate,
            repeatRate,
            isSmallRepeatSample:
                repeatRate !== null && members < ADMIN_SMALL_MEMBERS,
            change: toAdminChange(
                count,
                previous?.events[name]?.count ?? 0,
                previous?.days ?? 0,
                days,
            ),
        };
    });
export type AdminEventRow = ReturnType<typeof buildAdminEventRows>[number];

// highest first, rows without the rate last
export const sortAdminEventRows = (
    rows: AdminEventRow[],
    key: AdminEventSortKey,
) =>
    [...rows].sort(
        (a, b) => (b[key] ?? -1) - (a[key] ?? -1) || b.count - a.count,
    );

const PARAM_LABELS: Record<string, string> = {
    sign_in_method: '登入方式',
    page_name: '頁面',
    container_name: '位置',
    source: '入口',
    is_first: '是否第一件',
    gear_category: '裝備分類',
    consumable_category: '消耗品分類',
    import_size: '匯入件數',
    archive_reason: '封存原因',
    date_mode: '日期類型',
    locale: '語言',
};
const VALUE_LABELS: Record<string, Record<string, string>> = {
    page_name: { home: '首頁', 'trip-share': '公開行程' },
    container_name: { hero: '主視覺', 'key-features': '功能介紹' },
    source: {
        gears: '裝備庫',
        trip: '行程',
        'trip-share': '公開行程',
        gear: '裝備',
        archived: '封存裝備',
        categories: '分類管理',
        'gear-form': '裝備表單',
        library: '從裝備庫',
        new: '新增裝備',
        photo: '照片標註',
    },
    is_first: { true: '是', false: '否' },
    consumable_category: {
        food: '食物',
        drinks: '飲料',
        fuel: '燃料',
        cosmetics: '清潔保養',
        sanitary: '衛生用品',
        medical: '醫療用品',
        others: '其他',
        custom: '自訂分類',
    },
};

const formatParamValue = (param: string, value: string) => {
    if (param === 'gear_category') return formatAdminLabel('category', value);
    if (param === 'archive_reason') {
        return formatAdminLabel('archiveReason', value);
    }
    if (param === 'date_mode') return formatAdminLabel('dateMode', value);
    if (param === 'locale') return formatAdminLabel('locale', value);
    return VALUE_LABELS[param]?.[value] ?? value;
};

// the values of each param and the platforms of one event
export const buildAdminEventDetail = (
    period: AnalyticsPeriod,
    name: AnalyticsEventName,
) => {
    const toItems = (
        counts: [string, number][],
        toLabel: (key: string) => string,
    ) => {
        const total = counts.reduce((sum, [, count]) => sum + count, 0);
        return counts.map(([key, count]) => ({
            key,
            label: toLabel(key),
            count,
            ratio: ratio(count, total),
        }));
    };
    return {
        params: Object.entries(period.params[name] ?? {}).map(
            ([param, values]) => ({
                key: param,
                label: PARAM_LABELS[param] ?? param,
                items: toItems(
                    Object.entries(values).sort(([, a], [, b]) => b - a),
                    (value) => formatParamValue(param, value),
                ),
            }),
        ),
        platforms: toItems(
            ANALYTICS_PLATFORMS.map((platform) => [
                platform,
                period.eventPlatforms[name]?.[platform] ?? 0,
            ]),
            (platform) => ADMIN_PLATFORM_LABELS[platform as AnalyticsPlatform],
        ),
    };
};

// one value per period: `null` without statistics (a gap in the chart), 0 with
// statistics where the event didn't happen
export const buildAdminEventTrend = (
    periods: string[],
    statsOfPeriod: Record<
        string,
        { events: Record<string, AnalyticsCount> } | undefined
    >,
    name: AnalyticsEventName,
    metric: AdminEventMetric,
) =>
    periods.map((period) => {
        const stats = statsOfPeriod[period];
        return stats ? (stats.events[name]?.[metric] ?? 0) : null;
    });

const toStepLabel = ({ events, params }: AnalyticsFunnelStep) => {
    const label = events
        .map((name) => getAdminEventLabel(name as AnalyticsEventName))
        .join('／');
    return params?.is_first === 'true' ? `${label}（第一件）` : label;
};

export const buildAdminFunnels = (period: AnalyticsPeriod) =>
    Object.entries(ANALYTICS_FUNNELS).map(([key, { label, steps }]) => {
        const counts = steps.map((_, step) => period.funnels[key]?.[step] ?? 0);
        const first = counts[0] ?? 0;
        return {
            key,
            label,
            note: FUNNEL_NOTES[key],
            isSmallSample: first < ADMIN_SMALL_SESSIONS,
            overallRate: ratio(counts.at(-1) ?? 0, first),
            steps: steps.map((step, index) => ({
                label: toStepLabel(step),
                sessions: counts[index] ?? 0,
                // compared with the step before
                rate:
                    index === 0
                        ? null
                        : ratio(counts[index] ?? 0, counts[index - 1] ?? 0),
                // the length of the bar
                width: ratio(counts[index] ?? 0, first) ?? 0,
            })),
        };
    });
export type AdminFunnel = ReturnType<typeof buildAdminFunnels>[number];

// `internal` is not a way visitors found the site
export const buildAdminReferrers = (period: AnalyticsPeriod) =>
    ANALYTICS_REFERRERS.filter((referrer) => referrer !== 'internal').map(
        (referrer) => {
            const { sessions = 0, signUps = 0 } =
                period.referrers[referrer] ?? {};
            return {
                referrer,
                label: REFERRER_LABELS[referrer],
                sessions,
                signUps,
                signUpRate: ratio(signUps, sessions),
            };
        },
    );
