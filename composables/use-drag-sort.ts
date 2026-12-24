const EDGE = 70;
const EDGE_SPEED = 6;
// a finger has to rest on the handle first, or it starts to drag when it is
// there to scroll the page
const LONG_PRESS_DELAY = 300;
const LONG_PRESS_TOLERANCE = 10;

/**
 * Sorts a list of rows with the same height by dragging a handle, or with the
 * arrow keys on it. On a touch screen the handle is pressed for a moment before
 * it drags. The rows only move visually until they are dropped.
 *
 * The handle needs `touch-action: pan-y` and `onTouchmove`.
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

    const startDrag = (
        handle: HTMLElement,
        pointerId: number,
        index: number,
        clientY: number,
    ) => {
        const list = listRef.value;
        const row = list?.children[index] as HTMLElement | undefined;
        if (!list || !row) return;
        handle.setPointerCapture(pointerId);
        rowHeight = row.offsetHeight;
        const last = list.children.length - 1;
        const startY = clientY + window.scrollY;
        let y = clientY;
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

    const waitForLongPress = (event: PointerEvent, index: number) => {
        const handle = event.currentTarget as HTMLElement;
        const { pointerId, clientX, clientY } = event;
        let y = clientY;
        const cancel = () => stop?.();
        const onMove = (moveEvent: PointerEvent) => {
            y = moveEvent.clientY;
            const distance = Math.hypot(
                moveEvent.clientX - clientX,
                y - clientY,
            );
            if (distance > LONG_PRESS_TOLERANCE) cancel();
        };
        const timer = setTimeout(() => {
            cancel();
            startDrag(handle, pointerId, index, y);
        }, LONG_PRESS_DELAY);
        handle.addEventListener('pointermove', onMove);
        handle.addEventListener('pointerup', cancel);
        // the browser started to scroll
        handle.addEventListener('pointercancel', cancel);
        stop = () => {
            stop = undefined;
            clearTimeout(timer);
            handle.removeEventListener('pointermove', onMove);
            handle.removeEventListener('pointerup', cancel);
            handle.removeEventListener('pointercancel', cancel);
        };
    };

    const onPointerdown = (event: PointerEvent, index: number) => {
        if (event.button || stop) return;
        if (event.pointerType === 'touch') {
            waitForLongPress(event, index);
            return;
        }
        event.preventDefault(); // no text selection
        startDrag(
            event.currentTarget as HTMLElement,
            event.pointerId,
            index,
            event.clientY,
        );
    };
    /** Keeps the page still under the finger which drags */
    const onTouchmove = (event: TouchEvent) => {
        if (isDragging.value && event.cancelable) event.preventDefault();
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

    return {
        from,
        isDragging,
        onPointerdown,
        onTouchmove,
        onKeydown,
        getRowStyle,
    };
}
