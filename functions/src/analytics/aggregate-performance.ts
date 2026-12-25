import { Timestamp, getFirestore } from 'firebase-admin/firestore';
import { addDays, getDayStart, toDayKey } from './compute-daily-analytics';
import { computeDailyPerformance } from './compute-daily-performance';

const BACKFILL_DAYS = 7;
const ENVS: AnalyticsEnv[] = ['production', 'staging'];

const aggregateDay = async (day: string) => {
    const db = getFirestore();
    const daily = db.collection('performanceDaily');
    // a batch belongs to the day it arrived, so a finished day never changes
    const snapshot = await db
        .collection('performanceBatches')
        .where('receivedAt', '>=', Timestamp.fromMillis(getDayStart(day)))
        .where(
            'receivedAt',
            '<',
            Timestamp.fromMillis(getDayStart(addDays(day, 1))),
        )
        .get();
    const results = computeDailyPerformance(
        snapshot.docs.map((doc) => doc.data() as PerformanceBatch),
    );
    if (results.length === 0) return;
    const writes = db.batch();
    for (const { env, total, rows } of results) {
        writes.set(daily.doc(`${env}_${day}`), {
            env,
            date: day,
            total,
            samplesJson: JSON.stringify(rows),
            computedAt: Timestamp.now(),
        } satisfies PerformanceDaily);
    }
    await writes.commit();
    console.log('aggregatePerformance saved', day);
};

/**
 * Saves the performance numbers of the day before `now`, and of the days of the
 * last week which have none: they were missed, or nobody was there.
 */
export const runPerformanceAggregation = async (now: Date) => {
    const db = getFirestore();
    const statDay = addDays(toDayKey(now.getTime()), -1);
    for (let i = BACKFILL_DAYS - 1; i >= 0; i--) {
        const day = addDays(statDay, -i);
        const saved = await db.getAll(
            ...ENVS.map((env) =>
                db.collection('performanceDaily').doc(`${env}_${day}`),
            ),
        );
        if (day === statDay || saved.every((doc) => !doc.exists)) {
            await aggregateDay(day);
        }
    }
};
