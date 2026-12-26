import { collection, getDocs, query, where } from '~/utils/firestore/lazy';

// the numbers of /admin/performance: one document per day and environment,
// computed every night
export const useAdminPerformance = () => {
    const days = shallowRef<
        Partial<Record<AnalyticsEnv, AdminPerformanceDay[]>>
    >({});
    const isLoading = ref(true);
    const hasError = ref(false);
    const { errorToast } = useErrorToast();

    // yesterday is the newest day which can be there
    const lastDate = shiftAdminDay(
        new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Taipei' }),
        -1,
    );
    let loadedDays = 0;

    const load = async (range: number) => {
        if (range <= loadedDays) return;
        isLoading.value = true;
        hasError.value = false;
        try {
            const snapshot = await getDocs(
                query(
                    collection(
                        firebaseUtils.getFirestoreDB(),
                        'performanceDaily',
                    ),
                    where('date', '>=', shiftAdminDay(lastDate, 1 - range)),
                ),
            );
            const next: typeof days.value = {};
            for (const item of snapshot.docs) {
                const { env, date, samplesJson } =
                    item.data() as PerformanceDaily;
                (next[env] ??= []).push({
                    date,
                    rows: JSON.parse(samplesJson),
                });
            }
            for (const list of Object.values(next)) {
                list.sort((a, b) => a.date.localeCompare(b.date));
            }
            days.value = next;
            loadedDays = Math.max(loadedDays, range);
        } catch (error) {
            hasError.value = true;
            errorToast('讀取效能數據失敗', error);
        } finally {
            isLoading.value = false;
        }
    };

    return { days, lastDate, isLoading, hasError, load };
};
