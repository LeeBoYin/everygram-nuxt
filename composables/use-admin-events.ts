import {
    collection,
    doc,
    getDoc,
    getDocs,
    limit,
    orderBy,
    query,
    where,
} from '~/utils/firestore/lazy';

// the event statistics of /admin/events. Everything is computed every night,
// the page only reads it
export const useAdminEvents = () => {
    const latest = shallowRef<AnalyticsDaily | null>(null);
    // the statistics one range earlier, to compare `latest` with
    const previous = shallowRef<
        Partial<Record<AdminEventRange, AnalyticsDaily>>
    >({});
    // by date, filled as far back as the trends need
    const daily = shallowRef<Record<string, AnalyticsDaily>>({});
    const monthly = shallowRef<AnalyticsMonthly[] | null>(null);
    const isLoading = ref(true);
    const hasError = ref(false);
    const hasTrendError = ref(false);
    const { errorToast } = useErrorToast();

    const dailyRef = () =>
        collection(firebaseUtils.getFirestoreDB(), 'analyticsDaily');

    onMounted(async () => {
        try {
            // not by document id: Firestore can't sort it descending
            const snapshot = await getDocs(
                query(dailyRef(), orderBy('date', 'desc'), limit(1)),
            );
            const newest = snapshot.docs[0]?.data() as
                AnalyticsDaily | undefined;
            if (newest) {
                const entries = await Promise.all(
                    ADMIN_EVENT_RANGES.map(async (range) => {
                        const date = shiftAdminDay(newest.date, -range);
                        const before = await getDoc(doc(dailyRef(), date));
                        return [
                            range,
                            before.data() as AnalyticsDaily | undefined,
                        ] as const;
                    }),
                );
                previous.value = Object.fromEntries(entries);
                latest.value = newest;
            }
        } catch (error) {
            hasError.value = true;
            errorToast('讀取事件統計失敗', error);
        } finally {
            isLoading.value = false;
        }
    });

    let loadedDays = 0;
    // one document per day, only read when a longer range is shown
    const loadDaily = async (days: number) => {
        if (!latest.value || days <= loadedDays) return;
        const before = loadedDays;
        loadedDays = days;
        try {
            const from = shiftAdminDay(latest.value.date, 1 - days);
            const snapshot = await getDocs(
                query(dailyRef(), where('date', '>=', from)),
            );
            daily.value = {
                ...daily.value,
                ...Object.fromEntries(
                    snapshot.docs.map((item) => [
                        item.id,
                        item.data() as AnalyticsDaily,
                    ]),
                ),
            };
            hasTrendError.value = false;
        } catch (error) {
            loadedDays = before;
            hasTrendError.value = true;
            errorToast('讀取每日統計失敗', error);
        }
    };

    const loadMonthly = async () => {
        if (monthly.value) return;
        try {
            const snapshot = await getDocs(
                query(
                    collection(
                        firebaseUtils.getFirestoreDB(),
                        'analyticsMonthly',
                    ),
                    orderBy('month', 'asc'),
                ),
            );
            monthly.value = snapshot.docs.map(
                (item) => item.data() as AnalyticsMonthly,
            );
            hasTrendError.value = false;
        } catch (error) {
            hasTrendError.value = true;
            errorToast('讀取每月統計失敗', error);
        }
    };

    return {
        latest,
        previous,
        daily,
        monthly,
        isLoading,
        hasError,
        hasTrendError,
        loadDaily,
        loadMonthly,
    };
};
