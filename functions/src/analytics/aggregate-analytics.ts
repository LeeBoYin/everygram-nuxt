import { FieldPath, Timestamp, getFirestore } from 'firebase-admin/firestore';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { ANALYTICS_FUNNELS } from '../shared/analytics-schema';
import {
    BatchInput,
    DayData,
    addDays,
    computeDay,
    computePeriod,
    getDayStart,
    getMonthEnd,
    toDayKey,
} from './compute-daily-analytics';
import { runPerformanceAggregation } from './aggregate-performance';

const HOUR_MS = 60 * 60 * 1000;
// batches of a day can arrive until this hour of the next one
const LATE_HOURS = 3;
const BACKFILL_DAYS = 7;
const MAX_WINDOW_DAYS = 90;
// one more than the longest window, which is computed the morning after
const MEMBERS_RETENTION_DAYS = 91;
// what a later day needs of `analyticsDaily`, without the large `windows`
const STATS_FIELDS = [
    'date',
    'active',
    'events',
    'params',
    'eventPlatforms',
    'sessionPlatforms',
    'referrers',
    'funnels',
    'withoutVersion',
];

const readBatches = async (day: string): Promise<BatchInput[]> => {
    const end = getDayStart(addDays(day, 1)) + LATE_HOURS * HOUR_MS;
    const snapshot = await getFirestore()
        .collection('analyticsBatches')
        .where('receivedAt', '>=', Timestamp.fromMillis(getDayStart(day)))
        .where('receivedAt', '<', Timestamp.fromMillis(end))
        .get();
    return snapshot.docs.map((doc) => {
        const batch = doc.data() as AnalyticsBatch;
        return {
            ...batch,
            sessionStartedAt: batch.sessionStartedAt.toMillis(),
            receivedAt: batch.receivedAt.toMillis(),
            events: batch.events.map((event) => ({
                ...event,
                at: event.at.toMillis(),
            })),
        };
    });
};

// the saved days from `from` up to but without `to`, days without are skipped
const readDays = async (from: string, to: string): Promise<DayData[]> => {
    const db = getFirestore();
    const inRange = (name: string) =>
        db
            .collection(name)
            .orderBy(FieldPath.documentId())
            .startAt(from)
            .endBefore(to);
    const [daily, members] = await Promise.all([
        inRange('analyticsDaily')
            .select(...STATS_FIELDS)
            .get(),
        inRange('analyticsDailyMembers').get(),
    ]);
    const membersOfDay = new Map<string, AnalyticsMemberLists>(
        members.docs.map((doc) => [
            doc.id,
            JSON.parse((doc.data() as AnalyticsDailyMembers).membersJson),
        ]),
    );
    return daily.docs.map((doc) => ({
        stats: doc.data() as AnalyticsDayStats,
        members: membersOfDay.get(doc.id) ?? { active: [], events: {} },
    }));
};

// `latestDay` is the newest day of this run, months ending by then are complete.
// Returns `false` when nothing is saved, as it is before the release
const aggregateDay = async (day: string, latestDay: string) => {
    const [batches, history] = await Promise.all([
        readBatches(day),
        readDays(addDays(day, 1 - MAX_WINDOW_DAYS), day),
    ]);
    // the statistics start with the first production data: the days before it
    // stay missing, instead of being saved as zero forever
    const isProductionDay = batches.some(
        ({ env, sessionStartedAt }) =>
            env === 'production' && toDayKey(sessionStartedAt) <= day,
    );
    if (history.length === 0 && !isProductionDay) return false;
    const current = computeDay(day, batches, ANALYTICS_FUNNELS);
    const days = [...history, current];
    const lastDays = (count: number) => {
        const from = addDays(day, 1 - count);
        return computePeriod(days.filter(({ stats }) => stats.date >= from));
    };

    const db = getFirestore();
    const computedAt = Timestamp.now();
    // all or nothing: a day without `analyticsDaily` is computed again
    const writes = db.batch();
    writes.set(db.collection('analyticsDailyMembers').doc(day), {
        membersJson: JSON.stringify(current.members),
        expireAt: Timestamp.fromMillis(
            getDayStart(addDays(day, 1 + MEMBERS_RETENTION_DAYS)),
        ),
    } satisfies AnalyticsDailyMembers);
    writes.set(db.collection('analyticsDaily').doc(day), {
        ...current.stats,
        computedAt,
        windows: {
            '7': lastDays(7),
            '30': lastDays(30),
            '90': lastDays(90),
        },
    } satisfies AnalyticsDaily);

    const monthEnd = getMonthEnd(day);
    if (monthEnd <= latestDay) {
        const month = day.slice(0, 7);
        // only there when a day in the middle of a month was missing
        const later =
            day < monthEnd
                ? await readDays(addDays(day, 1), addDays(monthEnd, 1))
                : [];
        writes.set(db.collection('analyticsMonthly').doc(month), {
            month,
            ...computePeriod(
                [...days, ...later].filter(({ stats }) =>
                    stats.date.startsWith(month),
                ),
            ),
            computedAt,
        } satisfies AnalyticsMonthly);
    }
    await writes.commit();
    return true;
};

// the days of the last week which were missed, not before the first batch
const findMissingDays = async (statDay: string): Promise<string[]> => {
    const db = getFirestore();
    const first = await db
        .collection('analyticsBatches')
        .orderBy('receivedAt')
        .limit(1)
        .select('receivedAt')
        .get();
    if (first.empty) return [];
    const receivedAt: Timestamp = first.docs[0].get('receivedAt');
    const firstDay = toDayKey(receivedAt.toMillis());

    const days = Array.from({ length: BACKFILL_DAYS - 1 }, (_, i) =>
        addDays(statDay, i + 1 - BACKFILL_DAYS),
    ).filter((day) => day >= firstDay);
    if (days.length === 0) return [];
    const docs = await db.getAll(
        ...days.map((day) => db.collection('analyticsDaily').doc(day)),
    );
    return days.filter((_, i) => !docs[i].exists);
};

/**
 * Saves the statistics of the day before `now`. Everything is overwritten, so
 * running it again gives the same result.
 */
export const runAggregation = async (now: Date) => {
    const statDay = addDays(toDayKey(now.getTime()), -1);
    // oldest first, the windows of a day include the days before it
    for (const day of [...(await findMissingDays(statDay)), statDay]) {
        if (await aggregateDay(day, statDay)) {
            console.log('aggregateAnalytics saved', day);
        }
    }
};

export const aggregateAnalytics = onSchedule(
    {
        schedule: '0 3 * * *',
        timeZone: 'Asia/Taipei',
        region: 'asia-northeast1',
        timeoutSeconds: 300,
        memory: '512MiB',
        retryCount: 3,
    },
    async (event) => {
        // the scheduled time keeps the day right even if the run is delayed
        const now = event.scheduleTime
            ? new Date(event.scheduleTime)
            : new Date();
        await runAggregation(now);
        await runPerformanceAggregation(now);
    },
);
