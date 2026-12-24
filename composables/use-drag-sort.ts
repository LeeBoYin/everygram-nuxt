const EDGE = 70;
const EDGE_SPEED = 6;

/**
 * Sorts a list of rows with the same height by dragging a handle, or with the
 * arrow keys on it. The rows only move visually until they are dropped.
 */
export default function useDragSort({
    listRef,
    onSort,
}: {
    /** Its children are the rows */
    listRef: Ref<HTMLElement | null>;
    onSort: (from: number, to: number) => void;
}) {
    const from = ref(-1);
    const to = ref(-1);
    const offset = ref(0);
    const isDragging = computed(() => from.value >= 0);
    let rowHeight = 0;
    let stop: (() => void) | undefined;

    const onPointerdown = (event: PointerEvent, index: number) => {
        const list = listRef.value;
        const row = list?.children[index] as HTMLElement | undefined;
        if (event.button || !list || !row || isDragging.value) return;
        event.preventDefault(); // no text selection
        const handle = event.currentTarget as HTMLElement;
        handle.setPointerCapture(event.pointerId);
        rowHeight = row.offsetHeight;
        const last = list.children.length - 1;
        const startY = event.clientY + window.scrollY;
        let y = event.clientY;
        let frame = 0;
        from.value = index;
        to.value = index;

        const update = () => {
            const listRect = list.getBoundingClientRect();
            // only while there is more of the list to see
            if (y > window.innerHeight - EDGE) {
                if (listRect.bottom > window.innerHeight - EDGE) {
                    window.scrollBy(0, EDGE_SPEED);
                }
            } else if (y < EDGE * 2 && listRect.top < EDGE * 2) {
                window.scrollBy(0, -EDGE_SPEED);
            }
            offset.value = Math.max(
                -index * rowHeight,
                Math.min(
                    (last - index) * rowHeight,
                    y + window.scrollY - startY,
                ),
            );
            to.value = Math.round(index + offset.value / rowHeight);
            frame = requestAnimationFrame(update);
        };
        const onMove = (moveEvent: PointerEvent) => {
            y = moveEvent.clientY;
        };
        const finish = (isDropped: boolean) => {
            stop?.();
            const target = to.value;
            from.value = -1;
            to.value = -1;
            offset.value = 0;
            if (isDropped && target !== index) onSort(index, target);
        };
        const onUp = () => finish(true);
        const onCancel = () => finish(false);
        handle.addEventListener('pointermove', onMove);
        handle.addEventListener('pointerup', onUp);
        handle.addEventListener('pointercancel', onCancel);
        stop = () => {
            stop = undefined;
            cancelAnimationFrame(frame);
            handle.removeEventListener('pointermove', onMove);
            handle.removeEventListener('pointerup', onUp);
            handle.removeEventListener('pointercancel', onCancel);
        };
        update();
    };
    onBeforeUnmount(() => stop?.());

    const onKeydown = async (event: KeyboardEvent, index: number) => {
        const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
        if (!step) return;
        event.preventDefault();
        const target = index + step;
        if (target < 0 || target >= (listRef.value?.children.length ?? 0)) {
            return;
        }
        const handle = event.currentTarget as HTMLElement;
        onSort(index, target);
        await nextTick();
        handle.focus(); // moving it in the page takes the focus away
    };

    const getRowStyle = (index: number) => {
        if (!isDragging.value) return undefined;
        if (index === from.value) {
            return { transform: `translateY(${offset.value}px)` };
        }
        const isPassedDown = index > from.value && index <= to.value;
        const isPassedUp = index < from.value && index >= to.value;
        const shift = isPassedDown ? -rowHeight : isPassedUp ? rowHeight : 0;
        return {
            transform: `translateY(${shift}px)`,
            transition: 'transform 180ms',
        };
    };

    return { from, isDragging, onPointerdown, onKeydown, getRowStyle };
}
