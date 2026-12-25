// they show what is kept on the device
const OFFLINE_ROUTES = [
    'gears',
    'archived-gears',
    'gear-categories',
    'trips',
    'trip-id',
    'trip-id-packing',
    'menu',
];

const isOffline = ref(false);
const navigatedWhileOffline = ref(false);
let initialized = false;

export function useNetworkStatus() {
    const router = useRouter();
    const { offlineToast } = useAppToast();

    onMounted(() => {
        if (initialized || !import.meta.client) return;
        initialized = true;

        const sync = () => {
            isOffline.value = !navigator.onLine;
            if (!isOffline.value) {
                navigatedWhileOffline.value = false;
            }
        };

        sync();
        window.addEventListener('online', sync);
        window.addEventListener('offline', sync);

        router.afterEach((to, from) => {
            if (from.fullPath !== to.fullPath && !navigator.onLine) {
                isOffline.value = true;
                navigatedWhileOffline.value = !OFFLINE_ROUTES.includes(
                    String(to.name),
                );
            }
        });
    });

    const retryConnection = () => {
        if (!import.meta.client) return;
        if (navigator.onLine) {
            isOffline.value = false;
            navigatedWhileOffline.value = false;
            return;
        }
        offlineToast();
    };

    return {
        isOffline,
        navigatedWhileOffline,
        retryConnection,
    };
}
