import type { ShareGeometry } from '~/utils/draw-share-image';
import type { ShareMoves } from '~/utils/share-image-layout';

export type ShareDragTarget = { type: 'label' | 'dot'; id: string };
type Point = [x: number, y: number];

/** In pixels of the screen: a shorter move is a tap */
const DRAG_THRESHOLD = 5;
/** How far a finger may miss, everything on the card is small on a phone */
const REACH = 22;
/** In card pixels */
const KEY_STEP = 10;
const KEYS: Record<string, Point> = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
};

/**
 * Moves the labels, dots and numbers of a share image. Only for this image:
 * the tags of the photo stay where they are.
 */
export default function useShareDrag(
    geometry: Readonly<Ref<ShareGeometry | undefined>>,
) {
    /** 0 ~ 1 of the photo, so they are kept when the format changes */
    const dots = reactive<Record<string, Point>>({});
    const moves = shallowRef<ShareMoves>();
    const isMoving = ref(false);
    const hasMoves = computed(
        () => !!moves.value || Object.keys(dots).length > 0,
    );
    const reset = () => {
        moves.value = undefined;
        Object.keys(dots).forEach((id) => delete dots[id]);
    };

    const toPhoto = (x: number, y: number): Point => {
        const { photo } = geometry.value!;
        return [(x - photo.x) / photo.w, (y - photo.y) / photo.h];
    };
    const getPosition = ({ type, id }: ShareDragTarget): Point | undefined => {
        if (type === 'dot') {
            const dot = geometry.value?.dots.find((item) => item.id === id);
            return dot && [dot.x, dot.y];
        }
        const rect = geometry.value?.hits.find((hit) => hit.id === id)?.rect;
        return rect && [rect.x + rect.w / 2, rect.y + rect.h / 2];
    };
    /** From now on all labels stay where they are, unless one is in the way */
    const keepLabels = () => {
        if (!geometry.value?.hasMovableLabels) return;
        const labels = { ...moves.value?.labels };
        for (const { id, rect } of geometry.value.hits) {
            labels[id] = toPhoto(rect.x + rect.w / 2, rect.y + rect.h / 2);
        }
        moves.value = { labels };
    };
    const move = ({ type, id }: ShareDragTarget, x: number, y: number) => {
        if (!geometry.value) return;
        if (type === 'label') {
            moves.value = {
                labels: { ...moves.value?.labels, [id]: toPhoto(x, y) },
                fixed: id,
            };
            return;
        }
        const { photo } = geometry.value;
        const radius =
            geometry.value.dots.find((dot) => dot.id === id)?.radius ?? 0;
        const clamp = (value: number, start: number, size: number) =>
            Math.min(Math.max(value, start + radius), start + size - radius);
        dots[id] = toPhoto(
            clamp(x, photo.x, photo.w),
            clamp(y, photo.y, photo.h),
        );
        // no label is more important than the dot
        if (moves.value) moves.value = { labels: moves.value.labels };
    };

    /** The nearest one, a label if it covers a dot */
    const findTarget = (x: number, y: number, reach: number) => {
        const { hits, dots: points, hasMovableLabels } = geometry.value!;
        const found = [
            ...(hasMovableLabels ? hits : []).map(({ id, rect }) => ({
                target: { type: 'label' as const, id },
                distance: Math.hypot(
                    Math.max(rect.x - x, 0, x - rect.x - rect.w),
                    Math.max(rect.y - y, 0, y - rect.y - rect.h),
                ),
            })),
            ...points.map((dot) => ({
                target: { type: 'dot' as const, id: dot.id },
                distance: Math.max(
                    Math.hypot(dot.x - x, dot.y - y) - dot.radius,
                    0,
                ),
            })),
        ].filter(({ distance }) => distance <= reach);
        return found.reduce<(typeof found)[number] | undefined>(
            (best, item) =>
                !best || item.distance < best.distance ? item : best,
            undefined,
        )?.target;
    };

    let drag:
        | {
              pointerId: number;
              target: ShareDragTarget;
              start: Point;
              origin: Point;
              /** Card pixels per pixel of the screen */
              scale: number;
          }
        | undefined;
    let wasDragged = false;

    const onPointerdown = (event: PointerEvent) => {
        if (drag || !geometry.value || event.button || !event.isPrimary) return;
        wasDragged = false;
        const box = (event.currentTarget as Element).getBoundingClientRect();
        const scale = geometry.value.width / box.width;
        const target = findTarget(
            (event.clientX - box.left) * scale,
            (event.clientY - box.top) * scale,
            REACH * scale,
        );
        const origin = target && getPosition(target);
        if (!origin) return;
        drag = {
            pointerId: event.pointerId,
            target,
            start: [event.clientX, event.clientY],
            origin,
            scale,
        };
    };
    const endDrag = () => {
        drag = undefined;
        isMoving.value = false;
    };
    const onPointermove = (event: PointerEvent) => {
        if (event.pointerId !== drag?.pointerId) return;
        // let go outside of the card
        if (!event.buttons) return endDrag();
        const dx = event.clientX - drag.start[0];
        const dy = event.clientY - drag.start[1];
        if (!isMoving.value) {
            if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
            (event.currentTarget as Element).setPointerCapture(event.pointerId);
            keepLabels();
            isMoving.value = true;
            wasDragged = true;
        }
        const { target, origin, scale } = drag;
        move(target, origin[0] + dx * scale, origin[1] + dy * scale);
    };
    const onPointerup = (event: PointerEvent) => {
        if (event.pointerId === drag?.pointerId) endDrag();
    };
    /** The end of a drag is not a tap on the label */
    const onClickCapture = (event: MouseEvent) => {
        // the keyboard and screen readers click without a pointer
        if (wasDragged && event.detail) event.stopPropagation();
        wasDragged = false;
    };

    const onKeydown = (event: KeyboardEvent, target: ShareDragTarget) => {
        const direction = KEYS[event.key];
        const position = getPosition(target);
        if (!direction || !position || drag) return;
        if (target.type === 'label' && !geometry.value?.hasMovableLabels)
            return;
        event.preventDefault();
        keepLabels();
        const step = KEY_STEP * (event.shiftKey ? 5 : 1);
        move(
            target,
            position[0] + direction[0] * step,
            position[1] + direction[1] * step,
        );
    };

    return {
        dots: readonly(dots),
        moves,
        isMoving: readonly(isMoving),
        hasMoves,
        reset,
        onKeydown,
        listeners: {
            pointerdown: onPointerdown,
            pointermove: onPointermove,
            pointerup: onPointerup,
            pointercancel: onPointerup,
        },
        onClickCapture,
    };
}
