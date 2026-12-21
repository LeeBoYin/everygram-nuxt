const TAB_PATHS = new Set(['/gears', '/trips', '/menu']);
const tabScrollPositions = new Map<string, { y: number; width: number }>();

export function useTabScrollMemory() {
    const route = useRoute();
    const userStore = useUserStore();
    const { user } = storeToRefs(userStore);
    const { isLargeScreen } = useDeviceMeta();

    const saveCurrentTabScroll = (path = route.path) => {
        if (!import.meta.client || isLargeScreen.value || !TAB_PATHS.has(path))
            return;
        tabScrollPositions.set(path, {
            y: window.scrollY,
            width: window.innerWidth,
        });
    };

    const restoreTabScroll = (path = route.path) => {
        if (!import.meta.client) return;
        pauseScrollDirectionTracking(500);
        if (isLargeScreen.value || !TAB_PATHS.has(path)) return;

        const saved = tabScrollPositions.get(path);
        if (
            !saved ||
            saved.y <= 0 ||
            Math.abs(saved.width - window.innerWidth) > 32
        ) {
            return;
        }

        let cancelledByUser = false;
        const onUserInteract = () => {
            cancelledByUser = true;
        };
        window.addEventListener('touchstart', onUserInteract, {
            passive: true,
            once: true,
        });
        window.addEventListener('wheel', onUserInteract, {
            passive: true,
            once: true,
        });

        // Wait 2 animation frames after page:finish so we run after Nuxt's default scroll-to-top
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                if (!cancelledByUser) {
                    window.scrollTo({ top: saved.y, behavior: 'instant' });
                }
                window.removeEventListener('touchstart', onUserInteract);
                window.removeEventListener('wheel', onUserInteract);
            });
        });
    };

    const clearTabScrollMemory = () => {
        tabScrollPositions.clear();
    };

    watch(
        () => user.value?.uid,
        () => {
            clearTabScrollMemory();
        },
    );

    watch(isLargeScreen, () => {
        clearTabScrollMemory();
    });

    return {
        saveCurrentTabScroll,
        restoreTabScroll,
        clearTabScrollMemory,
    };
}
