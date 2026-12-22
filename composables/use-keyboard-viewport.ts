export function useKeyboardViewport() {
    const isKeyboardOpen = ref(false);
    let rafId: number | null = null;

    const update = () => {
        rafId = null;
        if (!import.meta.client) return;
        const vv = window.visualViewport;
        if (!vv) {
            isKeyboardOpen.value = false;
            return;
        }
        const heightDiff = window.innerHeight - vv.height;
        isKeyboardOpen.value = window.innerWidth < 1024 && heightDiff > 120;
        document.documentElement.style.setProperty(
            '--visual-viewport-height',
            `${Math.round(vv.height)}px`,
        );
        // iOS pans the page instead of resizing it when the keyboard opens
        document.documentElement.style.setProperty(
            '--visual-viewport-offset-top',
            `${Math.round(vv.offsetTop)}px`,
        );
    };

    const scheduleUpdate = () => {
        if (rafId !== null) return;
        rafId = requestAnimationFrame(update);
    };

    onMounted(() => {
        const vv = window.visualViewport;
        if (!vv) return;
        update();
        vv.addEventListener('resize', scheduleUpdate);
        vv.addEventListener('scroll', scheduleUpdate);
    });

    onBeforeUnmount(() => {
        if (rafId !== null) {
            cancelAnimationFrame(rafId);
        }
        const vv = window.visualViewport;
        if (!vv) return;
        vv.removeEventListener('resize', scheduleUpdate);
        vv.removeEventListener('scroll', scheduleUpdate);
    });

    return {
        isKeyboardOpen,
    };
}
