export default function useScrollPastElement(
    targetRef: Ref<HTMLElement | null>,
    options?: {
        selector?: string;
        topOffsetPx?: number;
    },
) {
    const isPast = ref(false);

    const check = () => {
        if (!import.meta.client) return;
        const root = targetRef.value;
        if (!root) {
            isPast.value = false;
            return;
        }
        const el = options?.selector
            ? (root.querySelector(options.selector) as HTMLElement | null) ||
              root
            : root;
        const offset = options?.topOffsetPx ?? 56;
        isPast.value = el.getBoundingClientRect().bottom <= offset;
    };

    onMounted(() => {
        window.addEventListener('scroll', check, { passive: true });
        window.addEventListener('resize', check, { passive: true });
        nextTick(check);
    });

    watch(
        targetRef,
        () => {
            if (import.meta.client) {
                nextTick(check);
            }
        },
        { flush: 'post' },
    );

    onBeforeUnmount(() => {
        if (!import.meta.client) return;
        window.removeEventListener('scroll', check);
        window.removeEventListener('resize', check);
    });

    return {
        isPast,
    };
}
