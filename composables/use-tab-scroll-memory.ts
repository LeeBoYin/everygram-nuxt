const tabScrollPositions = new Map<string, number>();

export function useTabScrollMemory() {
    const route = useRoute();
    const userStore = useUserStore();
    const { user } = storeToRefs(userStore);

    const saveCurrentTabScroll = (path = route.path) => {
        if (!import.meta.client) return;
        tabScrollPositions.set(path, window.scrollY);
    };

    const restoreTabScroll = (path = route.path) => {
        if (!import.meta.client) return;
        const savedY = tabScrollPositions.get(path);
        pauseScrollDirectionTracking(500);
        if (savedY === undefined || savedY <= 0) return;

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
                    window.scrollTo({ top: savedY, behavior: 'auto' });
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

    return {
        saveCurrentTabScroll,
        restoreTabScroll,
        clearTabScrollMemory,
    };
}
