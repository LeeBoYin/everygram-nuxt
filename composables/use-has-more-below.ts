/** Whether a scrolling list has more below what is visible. */
export default function useHasMoreBelow(
    getList: () => HTMLElement | null | undefined,
) {
    const hasMoreBelow = ref(false);
    watch(
        getList,
        (list, _, onCleanup) => {
            hasMoreBelow.value = false;
            if (!list) return;
            const update = () => {
                // positions can be fractions of a pixel
                hasMoreBelow.value =
                    list.scrollHeight - list.clientHeight - list.scrollTop > 1;
            };
            const observer = new ResizeObserver(update);
            observer.observe(list);
            list.addEventListener('scroll', update, { passive: true });
            update();
            onCleanup(() => {
                observer.disconnect();
                list.removeEventListener('scroll', update);
            });
        },
        { flush: 'post', immediate: true },
    );
    return hasMoreBelow;
}
