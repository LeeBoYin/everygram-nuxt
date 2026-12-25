// The daily statistics of the usage events. Pure, without imports from this
// package, so the unit tests can load it directly.
const DAY_MS = 24 * 60 * 60 * 1000;
// Asia/Taipei is UTC+8 all year round (no daylight saving time)
const TAIPEI_OFFSET_MS = 8 * 60 * 60 * 1000;

const ACQUISITION_FUNNEL = 'acquisition';
const SIGN_UP_EVENT = 'sign_up';

type Funnels = Record<string, AnalyticsFunnelDefinition>;

// an `AnalyticsBatch` with milliseconds instead of timestamps
export type BatchInput = {
    env: AnalyticsEnv;
    sessionId: string;
    sessionStartedAt: number;
    receivedAt: number;
    memberKey?: string;
    isExcluded?: true;
    platform: AnalyticsPlatform;
    referrer: AnalyticsReferrer;
    appVersion?: string;
    events: { name: string; at: number; params?: Record<string, string> }[];
};

type Session = {
    startedAt: number;
    memberKey?: string;
    platform: AnalyticsPlatform;
    referrer: AnalyticsReferrer;
    hasVersion: boolean;
    events: BatchInput['events'];
};

export type DayData = {
    stats: AnalyticsDayStats;
    members: AnalyticsMemberLists;
};

// 'YYYY-MM-DD' of the time in Asia/Taipei
export const toDayKey = (time: number): string =>
    new Date(time + TAIPEI_OFFSET_MS).toISOString().slice(0, 10);

export const getDayStart = (day: string): number =>
    Date.parse(`${day}T00:00:00Z`) - TAIPEI_OFFSET_MS;

export const addDays = (day: string, count: number): string =>
    toDayKey(getDayStart(day) + count * DAY_MS);

export const getMonthEnd = (day: string): string => {
    const year = Number(day.slice(0, 4));
    const month = Number(day.slice(5, 7));
    // `month` is 1-based, so day 0 of it for Date.UTC is the end of `month`
    return new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
};

/**
 * Merges the production batches by session. The whole session is left out if
 * an admin signed in, and belongs to the member who did.
 */
export const toSessions = (batches: BatchInput[]): Session[] => {
    const grouped = new Map<string, [BatchInput, ...BatchInput[]]>();
    const sorted = batches
        .filter((batch) => batch.env === 'production')
        .sort(
            (a, b) =>
                a.receivedAt - b.receivedAt ||
                a.sessionStartedAt - b.sessionStartedAt,
        );
    for (const batch of sorted) {
        const group = grouped.get(batch.sessionId);
        if (group) group.push(batch);
        else grouped.set(batch.sessionId, [batch]);
    }
    return [...grouped.values()]
        .filter((group) => !group.some((batch) => batch.isExcluded))
        .map((group) => ({
            // as reported by the earliest batch
            startedAt: group[0].sessionStartedAt,
            platform: group[0].platform,
            referrer: group[0].referrer,
            memberKey: group.find((batch) => batch.memberKey)?.memberKey,
            // `false` also if the app was updated in between
            hasVersion: group.every((batch) => batch.appVersion),
            // the sort is stable, so events of the same time keep their order
            events: group
                .flatMap((batch) => batch.events)
                .sort((a, b) => a.at - b.at),
        }));
};

const matchesStep = (
    { events, params = {} }: AnalyticsFunnelStep,
    event: BatchInput['events'][number],
): boolean =>
    events.includes(event.name) &&
    Object.entries(params).every(
        ([name, value]) => event.params?.[name] === value,
    );

// the number of steps done in order, other events may be in between
export const countReachedSteps = (
    events: BatchInput['events'],
    steps: readonly AnalyticsFunnelStep[],
): number => {
    let reached = 0;
    for (const event of events) {
        const next = steps[reached];
        if (next && matchesStep(next, event)) {
            reached++;
        }
    }
    return reached;
};

const increment = <K extends string>(
    counts: Partial<Record<K, number>>,
    key: K,
) => {
    counts[key] = (counts[key] ?? 0) + 1;
};

// funnels, referrers and platforms of a session, counted on the day it started
const addSession = (
    stats: AnalyticsDayStats,
    session: Session,
    funnels: Funnels,
) => {
    increment(stats.sessionPlatforms, session.platform);
    // a member signing in again is not a new visitor
    const isNewVisitor =
        !session.memberKey ||
        session.events.some((event) => event.name === SIGN_UP_EVENT);
    for (const [key, { steps, isNewVisitorOnly }] of Object.entries(funnels)) {
        if (isNewVisitorOnly && !isNewVisitor) continue;
        const reached = countReachedSteps(session.events, steps);
        stats.funnels[key] = steps.map(
            (_, step) =>
                (stats.funnels[key]?.[step] ?? 0) + (step < reached ? 1 : 0),
        );

        if (key === ACQUISITION_FUNNEL && reached > 0) {
            const referrer = (stats.referrers[session.referrer] ??= {
                sessions: 0,
                signUps: 0,
            });
            referrer.sessions++;
            if (reached === steps.length) referrer.signUps++;
        }
    }
};

/** The statistics of one day, from the batches of the sessions active in it. */
export const computeDay = (
    day: string,
    batches: BatchInput[],
    funnels: Funnels,
): DayData => {
    const stats: AnalyticsDayStats = {
        date: day,
        active: { members: 0, guestSessions: 0 },
        events: {},
        params: {},
        eventPlatforms: {},
        sessionPlatforms: {},
        referrers: {},
        funnels: Object.fromEntries(
            Object.entries(funnels).map(([key, { steps }]) => [
                key,
                steps.map(() => 0),
            ]),
        ),
    };
    let withoutVersion = 0;
    const activeMembers = new Set<string>();
    const eventMembers: Record<string, Set<string>> = {};

    for (const session of toSessions(batches)) {
        if (toDayKey(session.startedAt) === day) {
            addSession(stats, session, funnels);
        }

        // events are counted on their own day, which may be the next one
        const events = session.events.filter(
            (event) => toDayKey(event.at) === day,
        );
        if (events.length === 0) continue;
        if (!session.hasVersion) withoutVersion++;
        const { memberKey, platform } = session;
        if (memberKey) activeMembers.add(memberKey);
        else stats.active.guestSessions++;

        const guestEvents = new Set<string>();
        for (const { name, params = {} } of events) {
            const count = (stats.events[name] ??= {
                count: 0,
                members: 0,
                guestSessions: 0,
            });
            count.count++;
            eventMembers[name] ??= new Set();
            if (memberKey) {
                eventMembers[name].add(memberKey);
            } else if (!guestEvents.has(name)) {
                guestEvents.add(name);
                count.guestSessions++;
            }
            increment((stats.eventPlatforms[name] ??= {}), platform);
            for (const [param, value] of Object.entries(params)) {
                increment(((stats.params[name] ??= {})[param] ??= {}), value);
            }
        }
    }

    stats.withoutVersion = withoutVersion;
    stats.active.members = activeMembers.size;
    for (const [name, count] of Object.entries(stats.events)) {
        count.members = eventMembers[name]?.size ?? 0;
    }
    return {
        stats,
        members: {
            active: [...activeMembers].sort(),
            events: Object.fromEntries(
                Object.entries(eventMembers)
                    .filter(([, members]) => members.size > 0)
                    .map(([name, members]) => [name, [...members].sort()]),
            ),
        },
    };
};

// adds the numbers of `source` into `target`, at any depth
const addCounts = (target: any, source: object) => {
    for (const [key, value] of Object.entries(source)) {
        if (typeof value === 'number') {
            target[key] = (target[key] ?? 0) + value;
        } else {
            target[key] ??= Array.isArray(value) ? [] : {};
            addCounts(target[key], value);
        }
    }
};

// each list is one day, `repeatMembers` are in two or more of them
const countMembers = (lists: string[][]) => {
    const daysOfMember = new Map<string, number>();
    for (const list of lists) {
        for (const key of list) {
            daysOfMember.set(key, (daysOfMember.get(key) ?? 0) + 1);
        }
    }
    return {
        members: daysOfMember.size,
        repeatMembers: [...daysOfMember.values()].filter((days) => days > 1)
            .length,
    };
};

/**
 * The statistics of several days. Counts add up, members don't: they are the
 * union of the daily lists.
 */
export const computePeriod = (days: DayData[]): AnalyticsPeriod => {
    const period: AnalyticsPeriod = {
        days: days.length,
        active: { members: 0, repeatMembers: 0, guestSessions: 0 },
        events: {},
        params: {},
        eventPlatforms: {},
        sessionPlatforms: {},
        referrers: {},
        funnels: {},
    };
    for (const { stats } of days) {
        addCounts(period.params, stats.params);
        addCounts(period.eventPlatforms, stats.eventPlatforms);
        addCounts(period.sessionPlatforms, stats.sessionPlatforms);
        addCounts(period.referrers, stats.referrers);
        addCounts(period.funnels, stats.funnels);
        period.active.guestSessions += stats.active.guestSessions;
        if (stats.withoutVersion !== undefined) {
            period.withoutVersion ??= { sessions: 0 };
            period.withoutVersion.sessions += stats.withoutVersion;
            // the days are in order
            if (stats.withoutVersion > 0) {
                period.withoutVersion.lastDate = stats.date;
            }
        }
        for (const [name, { count, guestSessions }] of Object.entries(
            stats.events,
        )) {
            const total = (period.events[name] ??= {
                count: 0,
                members: 0,
                guestSessions: 0,
                repeatMembers: 0,
            });
            total.count += count;
            total.guestSessions += guestSessions;
        }
    }
    Object.assign(
        period.active,
        countMembers(days.map(({ members }) => members.active)),
    );
    for (const [name, total] of Object.entries(period.events)) {
        Object.assign(
            total,
            countMembers(days.map(({ members }) => members.events[name] ?? [])),
        );
    }
    return period;
};
