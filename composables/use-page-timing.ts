let startedAt = 0; // the time origin: when the page started to load
let load: PerformanceLoad | undefined; // `undefined` until known
let initialLoad: PerformanceLoad = 'cold';
let wasHidden = false;
let isReported = false;

if (import.meta.client) {
    wasHidden = document.hidden;
    // timers and frames stand still in the background
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) wasHidden = true;
    });
}

/** Measures how long a page takes until it shows its data. */
export default function usePageTiming() {
    const route = useRoute();

    const startNavigation = () => {
        startedAt = performance.now();
        load = 'in_app';
        wasHidden = document.hidden;
        isReported = false;
    };
    const setInitialLoad = (value: PerformanceLoad) => {
        initialLoad = value;
    };

    /** Call in a page: `isReady` is true once its data is rendered. */
    const measureDataReady = (isReady: () => boolean) => {
        const page = toPerformancePage(route.name);
        const report = () => {
            if (isReported || wasHidden) return;
            isReported = true;
            const value = Math.round(performance.now() - startedAt);
            const currentLoad = load;
            // `initialLoad` is known once the page is idle
            onNuxtReady(() =>
                analyticsUtils.logMetric({
                    name: 'data_ready',
                    value,
                    page,
                    load: currentLoad ?? initialLoad,
                }),
            );
        };
        onMounted(() => {
            const stop = watch(
                isReady,
                (ready) => {
                    if (!ready) return;
                    nextTick(() => stop());
                    // after the frame which shows it
                    requestAnimationFrame(() => setTimeout(report));
                },
                { immediate: true, flush: 'post' },
            );
        });
    };

    return { startNavigation, setInitialLoad, measureDataReady };
}
