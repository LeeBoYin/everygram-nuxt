const EDGE_WIDTH = 20;
const DECIDE_DISTANCE = 6;
const CLOSE_RATIO = 0.25;
const FLICK_SPEED = 0.5; // px per ms
const SPEED_SAMPLES = 6;
const SPRING_BACK_MS = 220;

/**
 * Closes a sheet by dragging it down: from its header at any time, from its
 * content only when that is scrolled to the top.
 * Bind the handlers to an element inside the panel.
 */
export default function useDragDownToClose({
    panelSelector,
    overlaySelector,
    ignoreSelector,
    isOpen,
    onClose,
}: {
    panelSelector: string;
    overlaySelector: string;
    /** Parts of the panel that don't move it */
    ignoreSelector: string;
    isOpen: () => boolean;
    /** May keep the panel open, e.g. to ask about unsaved content */
    onClose: () => void;
}) {
    let panel: HTMLElement | null = null;
    let state: 'idle' | 'undecided' | 'dragging' = 'idle';
    let canDrag = false;
    let isEdgeTap = false;
    let start = { x: 0, y: 0 };
    let samples: { y: number; time: number }[] = [];

    const getOverlay = () =>
        document.querySelector<HTMLElement>(overlaySelector);

    const moveTo = (offset: number, transition = 'none') => {
        if (!panel) return;
        panel.style.transition = transition && `transform ${transition}`;
        panel.style.transform = offset ? `translate3d(0, ${offset}px, 0)` : '';
        const overlay = getOverlay();
        if (!overlay) return;
        overlay.style.transition = transition && `opacity ${transition}`;
        overlay.style.opacity = offset
            ? String(1 - offset / panel.offsetHeight)
            : '';
    };
    const springBack = () => moveTo(0, `${SPRING_BACK_MS}ms ease-out`);

    const isScrolledDown = (target: HTMLElement) => {
        let element: HTMLElement | null = target;
        while (element && element !== panel) {
            if (element.scrollTop > 0) return true;
            element = element.parentElement;
        }
        return false;
    };

    const onTouchstart = (event: TouchEvent) => {
        const touch = event.touches[0];
        if (!touch || event.touches.length > 1) {
            if (state === 'dragging') springBack();
            state = 'idle';
            return;
        }
        const target = event.target as HTMLElement;
        panel = (event.currentTarget as HTMLElement).closest(panelSelector);
        start = { x: touch.clientX, y: touch.clientY };
        samples = [];
        state = 'undecided';
        // in the field that is being edited it moves the cursor
        canDrag =
            !target.closest(ignoreSelector) &&
            !(
                target === document.activeElement &&
                target.matches('input, textarea')
            ) &&
            !isScrolledDown(target);
        // iOS would go back to the page before the one behind the sheet
        isEdgeTap = isIOS() && touch.clientX <= EDGE_WIDTH;
        if (isEdgeTap) event.preventDefault();
    };

    const onTouchmove = (event: TouchEvent) => {
        const touch = event.touches[0];
        if (state === 'idle' || !touch) return;
        const x = touch.clientX - start.x;
        const y = touch.clientY - start.y;
        if (state === 'undecided') {
            if (Math.hypot(x, y) < DECIDE_DISTANCE) return;
            isEdgeTap = false;
            state = canDrag && y > Math.abs(x) ? 'dragging' : 'idle';
            if (state === 'idle') return;
        }
        if (event.cancelable) event.preventDefault(); // no scrolling meanwhile
        samples = [
            ...samples.slice(1 - SPEED_SAMPLES),
            { y: touch.clientY, time: event.timeStamp },
        ];
        moveTo(Math.max(0, y));
    };

    const onTouchend = (event: TouchEvent) => {
        if (isEdgeTap && state === 'undecided') replayTap(event);
        isEdgeTap = false;
        const wasDragging = state === 'dragging';
        state = 'idle';
        const touch = event.changedTouches[0];
        if (!wasDragging || !panel || !touch) return;
        const first = samples[0]!;
        const last = samples.at(-1)!;
        const speed = (last.y - first.y) / (last.time - first.time || 1);
        const distance = touch.clientY - start.y;
        const isFar = distance > panel.offsetHeight * CLOSE_RATIO;
        if (distance > 0 && (isFar || speed > FLICK_SPEED)) onClose();
        // closing goes on from here; otherwise it returns before the question
        setTimeout(() => isOpen() && springBack(), 30);
    };

    const onTouchcancel = () => {
        if (state === 'dragging') springBack();
        state = 'idle';
        isEdgeTap = false;
    };

    return {
        touchstart: onTouchstart,
        touchmove: onTouchmove,
        touchend: onTouchend,
        touchcancel: onTouchcancel,
    };
}
