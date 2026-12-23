const EDGE_WIDTH = 20;
const TAP_DISTANCE = 10;
const CLOSE_RATIO = 0.3;
const FLICK_SPEED = 0.5; // px per ms
const SPRING_BACK_MS = 250;

/**
 * Replaces the swipe back of iOS, which always slides the page out sideways:
 * swiping from the left edge moves the panel down, the way it came in.
 * Bind the handlers to an element inside the panel.
 */
export default function useSwipeToClose({
    panelSelector,
    isOpen,
    onClose,
}: {
    panelSelector: string;
    isOpen: () => boolean;
    /** May keep the panel open, e.g. to ask about unsaved content */
    onClose: () => void;
}) {
    let panel: HTMLElement | null = null;
    let start = { x: 0, y: 0, time: 0 };
    let isTap = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const springBack = (element: HTMLElement) => {
        element.style.transition = `transform ${SPRING_BACK_MS}ms ease-out`;
        element.style.transform = '';
    };

    const onTouchstart = (event: TouchEvent) => {
        const touch = event.touches[0];
        if (!isIOS() || !touch || event.touches.length > 1) return;
        if (touch.clientX > EDGE_WIDTH) return;
        event.preventDefault(); // keeps iOS from starting its own swipe
        clearTimeout(timer);
        panel = (event.currentTarget as HTMLElement).closest(panelSelector);
        start = { x: touch.clientX, y: touch.clientY, time: event.timeStamp };
        isTap = true;
    };

    const onTouchmove = (event: TouchEvent) => {
        const touch = event.touches[0];
        if (!panel || !touch) return;
        const distance = Math.max(0, touch.clientX - start.x);
        if (Math.hypot(distance, touch.clientY - start.y) > TAP_DISTANCE) {
            isTap = false;
        }
        if (isTap) return;
        const progress = distance / window.innerWidth;
        panel.style.transition = 'none';
        panel.style.transform = `translate3d(0, ${progress * 100}%, 0)`;
    };

    const onTouchend = (event: TouchEvent) => {
        const touch = event.changedTouches[0];
        if (!panel || !touch) return;
        const element = panel;
        panel = null;
        if (isTap) {
            // preventDefault also cancelled the tap
            const target = (event.target as HTMLElement).closest<HTMLElement>(
                'button, input, textarea',
            );
            target?.focus();
            target?.click();
            return;
        }
        const distance = touch.clientX - start.x;
        const isFlick =
            distance / (event.timeStamp - start.time) > FLICK_SPEED &&
            distance > TAP_DISTANCE * 3;
        if (!isFlick && distance < window.innerWidth * CLOSE_RATIO) {
            springBack(element);
            return;
        }
        onClose();
        timer = setTimeout(() => isOpen() && springBack(element), 200);
    };

    const onTouchcancel = () => {
        if (panel) springBack(panel);
        panel = null;
    };

    onBeforeUnmount(() => clearTimeout(timer));

    return {
        touchstart: onTouchstart,
        touchmove: onTouchmove,
        touchend: onTouchend,
        touchcancel: onTouchcancel,
    };
}
