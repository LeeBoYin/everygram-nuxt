import type { Rect, Size } from '~/utils/photo-tags';
import { MAX_ZOOM, zoomRect } from '~/utils/photo-zoom';

type Position = { x: number; y: number };
type Gesture = {
    type: 'pinch' | 'pan';
    from: Position;
    distance: number;
    rect: Rect;
    scale: number;
};

const MIN_SHOWN_ZOOM = 1.05;
const PAN_DISTANCE = 6;
const CLICK_DELAY = 400; // of the click some browsers still send

/** Two fingers in `box` zoom what is in it, then one finger moves it */
export default function usePinchZoom({
    box,
    boxSize,
    baseRect,
    canPan,
    onPinch,
}: {
    box: Readonly<Ref<HTMLElement | null>>;
    boxSize: Readonly<Ref<Size>>;
    /** Where it is without zoom */
    baseRect: Readonly<Ref<Rect>>;
    /** `false` if this finger drags something else */
    canPan: (event: TouchEvent) => boolean;
    /** The second finger has touched it */
    onPinch?: () => void;
}) {
    // touch events: pointer events end as soon as the browser scrolls
    const zoomedRect = ref<Rect>();
    const rect = computed(() => zoomedRect.value ?? baseRect.value);
    const scale = computed(() =>
        baseRect.value.width ? rect.value.width / baseRect.value.width : 1,
    );
    const gesture = shallowRef<Gesture>();
    let movedAt = 0;

    const readTouches = ({ touches }: TouchEvent) => {
        const { left, top } = box.value!.getBoundingClientRect();
        const points = [...touches].slice(0, 2).map(({ clientX, clientY }) => ({
            x: clientX - left,
            y: clientY - top,
        }));
        const [a, b = a] = points as [Position, Position?];
        return {
            center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
            distance: Math.hypot(a.x - b.x, a.y - b.y),
        };
    };
    const startGesture = (event: TouchEvent, type: Gesture['type']) => {
        const { center, distance } = readTouches(event);
        gesture.value = {
            type,
            from: center,
            distance: Math.max(distance, 1),
            rect: { ...rect.value },
            scale: scale.value,
        };
    };
    const onTouchstart = (event: TouchEvent) => {
        if (event.touches.length === 2) {
            if (event.cancelable) event.preventDefault();
            onPinch?.();
            startGesture(event, 'pinch');
        } else if (event.touches.length === 1 && zoomedRect.value) {
            if (canPan(event)) startGesture(event, 'pan');
        }
    };
    const onTouchmove = (event: TouchEvent) => {
        const current = gesture.value;
        if (!current) return;
        if (event.cancelable) event.preventDefault();
        const { center, distance } = readTouches(event);
        const isPinch = current.type === 'pinch';
        if (
            isPinch ||
            Math.hypot(center.x - current.from.x, center.y - current.from.y) >
                PAN_DISTANCE
        ) {
            movedAt = Date.now();
        }
        zoomedRect.value = zoomRect(
            current.rect,
            { base: baseRect.value, box: boxSize.value },
            {
                scale: isPinch
                    ? Math.min(
                          Math.max(
                              (current.scale * distance) / current.distance,
                              1,
                          ),
                          MAX_ZOOM,
                      )
                    : current.scale,
                from: current.from,
                to: center,
            },
        );
    };
    const resetZoom = () => {
        zoomedRect.value = undefined;
        gesture.value = undefined;
    };
    const onTouchend = (event: TouchEvent) => {
        if (!gesture.value) return;
        if (gesture.value.type === 'pinch') movedAt = Date.now();
        if (event.touches.length === 1 && scale.value >= MIN_SHOWN_ZOOM) {
            startGesture(event, 'pan'); // the other finger is still there
        } else if (!event.touches.length) {
            gesture.value = undefined;
            if (scale.value < MIN_SHOWN_ZOOM) resetZoom();
        }
    };
    watch(box, (element, _, onCleanup) => {
        if (!element) return;
        const listeners = {
            touchstart: onTouchstart,
            touchmove: onTouchmove,
            touchend: onTouchend,
            touchcancel: onTouchend,
        };
        const entries = Object.entries(listeners) as [
            keyof typeof listeners,
            (event: TouchEvent) => void,
        ][];
        // Vue would make them passive in some browsers
        entries.forEach(([name, listener]) =>
            element.addEventListener(name, listener, { passive: false }),
        );
        onCleanup(() =>
            entries.forEach(([name, listener]) =>
                element.removeEventListener(name, listener),
            ),
        );
    });

    const isPinching = computed(() => gesture.value?.type === 'pinch');
    const isZoomed = computed(() => !!zoomedRect.value || isPinching.value);

    /** Moving the photo is not a click on it */
    const onClickCapture = (event: MouseEvent) => {
        if (Date.now() - movedAt < CLICK_DELAY) event.stopPropagation();
    };

    return { rect, isZoomed, isPinching, resetZoom, onClickCapture };
}
