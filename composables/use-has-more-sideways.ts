/** Whether a row that scrolls sideways has more on either side. */
export default function useHasMoreSideways(
    getRow: () => HTMLElement | null | undefined,
) {
    const hasMoreLeft = ref(false);
    const hasMoreRight = ref(false);
    watch(
        getRow,
        (row, _, onCleanup) => {
            hasMoreLeft.value = false;
            hasMoreRight.value = false;
            if (!row) return;
            const update = () => {
                // positions can be fractions of a pixel
                hasMoreLeft.value = row.scrollLeft > 1;
                hasMoreRight.value =
                    row.scrollWidth - row.clientWidth - row.scrollLeft > 1;
            };
            const observer = new ResizeObserver(update);
            observer.observe(row);
            row.addEventListener('scroll', update, { passive: true });
            update();
            onCleanup(() => {
                observer.disconnect();
                row.removeEventListener('scroll', update);
            });
        },
        { flush: 'post', immediate: true },
    );
    return { hasMoreLeft, hasMoreRight };
}
