// Measures how fast the app is on the devices of its users. Shown in
// /admin/performance.
import type { MetricType } from 'web-vitals';

// store actions which save something and wait for the server
const SAVE_ACTIONS = new Set([
    'createGear',
    'updateGear',
    'createTrip',
    'updateTrip',
    'updateTripPacking',
    'setGearsToTrip',
    'addConsumableToTrip',
    'updateConsumableInTrip',
]);

/** Whether the code of the app came from the cache of the browser */
const getInitialLoad = (): PerformanceLoad => {
    const scripts = (
        performance.getEntriesByType('resource') as PerformanceResourceTiming[]
    ).filter(({ name }) => /\/_nuxt\/[^?]+\.js$/.test(name));
    return scripts.length > 0 &&
        scripts.every(({ transferSize }) => transferSize === 0)
        ? 'warm'
        : 'cold';
};

export default defineNuxtPlugin((nuxtApp) => {
    const router = useRouter();
    const config = useRuntimeConfig();
    const { startNavigation, setInitialLoad } = usePageTiming();
    analyticsUtils.setAppVersion(String(config.public.APP_VERSION));

    router.beforeEach((to, from) => {
        // not for the first page, nor when only the query changes
        if (from.matched.length && to.path !== from.path) startNavigation();
    });

    onNuxtReady(async () => {
        const load = getInitialLoad();
        setInitialLoad(load);
        const page = toPerformancePage(router.currentRoute.value.name);
        const report = ({ name, value, navigationType }: MetricType) => {
            // shown from memory at once, would only make the numbers look good
            if (navigationType === 'back-forward-cache') return;
            analyticsUtils.logMetric({
                name: name.toLowerCase() as PerformanceMetricName,
                value: name === 'CLS' ? +value.toFixed(4) : Math.round(value),
                page,
                load,
            });
        };
        try {
            const vitals = await import('web-vitals');
            vitals.onLCP(report);
            vitals.onINP(report);
            vitals.onCLS(report);
            vitals.onFCP(report);
            vitals.onTTFB(report);
        } catch {
            // offline, or a new version was released
        }
    });

    nuxtApp.hook('app:beforeMount', () => {
        for (const store of [useUserGearsStore(), useUserTripsStore()]) {
            store.$onAction(({ name, after }) => {
                if (!SAVE_ACTIONS.has(name)) return;
                const page = toPerformancePage(router.currentRoute.value.name);
                const startedAt = performance.now();
                after(() => {
                    // waiting for a connection or in the background says
                    // nothing about the speed
                    if (!navigator.onLine || document.hidden) return;
                    analyticsUtils.logMetric({
                        name: 'save',
                        value: Math.round(performance.now() - startedAt),
                        page,
                        load: 'in_app',
                    });
                });
            });
        }
    });
});
