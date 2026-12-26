const EDGE = 70;
const EDGE_SPEED = 6;
// a finger has to rest on the handle first, or it starts to drag when it is
// there to scroll the page
const LONG_PRESS_DELAY = 300;
const LONG_PRESS_TOLERANCE = 10;
// a mouse which moves less than this has clicked
const CLICK_TOLERANCE = 5;
// the click which ends a drag comes right after it
const CLICK_AFTER_DRAG_MS = 100;

/**
 * Sorts a list of rows with the same height by dragging a handle, or with the
 * arrow keys on it. On a touch screen the handle is pressed for a moment before
 * it drags. The rows only move visually until they are dropped.
 *
 * The handle needs `touch-action: pan-y` and `onTouchmove`.
 *
 * With `axis: 'x'` it sorts tiles of the same width next to each other. A handle
 * which is also a button (`isHandleClickable`) still gets the click of a tap:
 * the mouse has to move before it drags, and a drag ends without a click.
 */
export default function useDragSort({
    listRef,
    onSort,
    axis = 'y',
    getCount,
    isHandleClickable = false,
}: {
    /** Its children are the rows */
    listRef: Ref<HTMLElement | null>;
    onSort: (from: number, to: number) => void;
    axis?: 'x' | 'y';
    /** When only the first children are sorted */
    getCount?: () => number;
    isHandleClickable?: boolean;
}) {
    const from = ref(-1);
    const to = ref(-1);
    const offset = ref(0);
    const isDragging = computed(() => from.value >= 0);
    // from the start of one row to the start of the next
    let rowSize = 0;
    let stop: (() => void) | undefined;

    const skipNextClick = (handle: HTMLElement) => {
        const skip = (event: Event) => {
            if (!handle.contains(event.target as Node)) return;
            event.preventDefault();
            event.stopPropagation();
        };
        window.addEventListener('click', skip, true);
        setTimeout(
            () => window.removeEventListener('click', skip, true),
            CLICK_AFTER_DRAG_MS,
        );
    };

    const getSize = () => getCount?.() ?? listRef.value?.children.length ?? 0;

    const startDrag = (
        handle: HTMLElement,
        pointerId: number,
        index: number,
        clientX: number,
        clientY: number,
    ) => {
        const list = listRef.value;
        const row = list?.children[index] as HTMLElement | undefined;
        if (!list || !row) return;
        handle.setPointerCapture(pointerId);
        const [first, second] = list.children as unknown as HTMLElement[];
        rowSize =
            axis === 'x' && second
                ? second.offsetLeft - first!.offsetLeft
                : row.offsetHeight;
        const last = getSize() - 1;
        const startX = clientX;
        const startY = clientY + window.scrollY;
        let x = clientX;
        let y = clientY;
        let frame = 0;
        from.value = index;
        to.value = index;

        const scrollAtEdge = () => {
            const listRect = list.getBoundingClientRect();
            // only while there is more of the list to see
            if (y > window.innerHeight - EDGE) {
                if (listRect.bottom > window.innerHeight - EDGE) {
                    window.scrollBy(0, EDGE_SPEED);
                }
            } else if (y < EDGE * 2 && listRect.top < EDGE * 2) {
                window.scrollBy(0, -EDGE_SPEED);
            }
        };
        const update = () => {
            if (axis === 'y') scrollAtEdge();
            const moved =
                axis === 'x' ? x - startX : y + window.scrollY - startY;
            offset.value = Math.max(
                -index * rowSize,
                Math.min((last - index) * rowSize, moved),
            );
            to.value = Math.round(index + offset.value / rowSize);
            frame = requestAnimationFrame(update);
        };
        const onMove = (moveEvent: PointerEvent) => {
            x = moveEvent.clientX;
            y = moveEvent.clientY;
        };
        const finish = (isDropped: boolean) => {
            stop?.();
            if (isHandleClickable) skipNextClick(handle);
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
        let x = clientX;
        let y = clientY;
        const cancel = () => stop?.();
        const onMove = (moveEvent: PointerEvent) => {
            x = moveEvent.clientX;
            y = moveEvent.clientY;
            const distance = Math.hypot(x - clientX, y - clientY);
            if (distance > LONG_PRESS_TOLERANCE) cancel();
        };
        const timer = setTimeout(() => {
            cancel();
            startDrag(handle, pointerId, index, x, y);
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

    const waitForMove = (event: PointerEvent, index: number) => {
        const handle = event.currentTarget as HTMLElement;
        const { pointerId, clientX, clientY } = event;
        handle.setPointerCapture(pointerId);
        const cancel = () => stop?.();
        const onMove = (moveEvent: PointerEvent) => {
            const distance = Math.hypot(
                moveEvent.clientX - clientX,
                moveEvent.clientY - clientY,
            );
            if (distance <= CLICK_TOLERANCE) return;
            cancel();
            startDrag(handle, pointerId, index, clientX, clientY);
        };
        handle.addEventListener('pointermove', onMove);
        handle.addEventListener('pointerup', cancel);
        handle.addEventListener('pointercancel', cancel);
        stop = () => {
            stop = undefined;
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
        if (isHandleClickable) {
            waitForMove(event, index);
            return;
        }
        startDrag(
            event.currentTarget as HTMLElement,
            event.pointerId,
            index,
            event.clientX,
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
        if (target < 0 || target >= getSize()) {
            return;
        }
        const handle = event.currentTarget as HTMLElement;
        onSort(index, target);
        await nextTick();
        handle.focus(); // moving it in the page takes the focus away
    };

    const getRowStyle = (index: number) => {
        if (!isDragging.value) return undefined;
        const translate = axis === 'x' ? 'translateX' : 'translateY';
        if (index === from.value) {
            return { transform: `${translate}(${offset.value}px)` };
        }
        const isPassedDown = index > from.value && index <= to.value;
        const isPassedUp = index < from.value && index >= to.value;
        const shift = isPassedDown ? -rowSize : isPassedUp ? rowSize : 0;
        return {
            transform: `${translate}(${shift}px)`,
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
