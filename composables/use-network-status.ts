const isOffline = ref(false);
const navigatedWhileOffline = ref(false);
let initialized = false;

export function useNetworkStatus() {
    const router = useRouter();
    const toast = useToast();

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
                navigatedWhileOffline.value = true;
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
        const { $i18n } = useNuxtApp();
        toast.add({
            color: 'error',
            icon: 'i-material-symbols-light-wifi-off-rounded',
            title: $i18n.t('INFO_OFFLINE_BANNER'),
            duration: constants.TOAST_TTL_ERROR,
        });
    };

    return {
        isOffline,
        navigatedWhileOffline,
        retryConnection,
    };
}
