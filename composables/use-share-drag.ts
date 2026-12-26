import type { ShareGeometry } from '~/utils/draw-share-image';
import type { ShareMoves } from '~/utils/share-image-layout';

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

/** Moves the labels of a share image. Only for this image: nothing is saved. */
export default function useShareDrag(
    geometry: Readonly<Ref<ShareGeometry | undefined>>,
) {
    const moves = shallowRef<ShareMoves>();
    const isMoving = ref(false);

    /** 0 ~ 1 of the photo, so they are kept when the format changes */
    const toPhoto = (x: number, y: number): Point => {
        const { photo } = geometry.value!;
        return [(x - photo.x) / photo.w, (y - photo.y) / photo.h];
    };
    const getPosition = (id: string): Point | undefined => {
        const rect = geometry.value?.hits.find((hit) => hit.id === id)?.rect;
        return rect && [rect.x + rect.w / 2, rect.y + rect.h / 2];
    };
    /** From now on all labels stay where they are, unless one is in the way */
    const keepLabels = () => {
        const labels = { ...moves.value?.labels };
        for (const { id, rect } of geometry.value?.hits ?? []) {
            labels[id] = toPhoto(rect.x + rect.w / 2, rect.y + rect.h / 2);
        }
        moves.value = { labels };
    };
    const move = (id: string, x: number, y: number) => {
        if (!geometry.value) return;
        moves.value = {
            labels: { ...moves.value?.labels, [id]: toPhoto(x, y) },
            fixed: id,
        };
    };

    /** The nearest label */
    const findLabel = (x: number, y: number, reach: number) => {
        let nearest: string | undefined;
        let best = Infinity;
        for (const { id, rect } of geometry.value!.hits) {
            const distance = Math.hypot(
                Math.max(rect.x - x, 0, x - rect.x - rect.w),
                Math.max(rect.y - y, 0, y - rect.y - rect.h),
            );
            if (distance > reach || distance >= best) continue;
            nearest = id;
            best = distance;
        }
        return nearest;
    };

    let drag:
        | {
              pointerId: number;
              id: string;
              start: Point;
              origin: Point;
              /** Card pixels per pixel of the screen */
              scale: number;
              /** Before the drag */
              moves?: ShareMoves;
          }
        | undefined;
    let wasDragged = false;

    const onPointerdown = (event: PointerEvent) => {
        if (drag || event.button || !event.isPrimary) return;
        wasDragged = false;
        if (!geometry.value?.hasMovableLabels) return;
        const box = (event.currentTarget as Element).getBoundingClientRect();
        const scale = geometry.value.width / box.width;
        const id = findLabel(
            (event.clientX - box.left) * scale,
            (event.clientY - box.top) * scale,
            REACH * scale,
        );
        const origin = id && getPosition(id);
        if (!origin) return;
        drag = {
            pointerId: event.pointerId,
            id,
            start: [event.clientX, event.clientY],
            origin,
            scale,
            moves: moves.value,
        };
    };
    const endDrag = () => {
        drag = undefined;
        isMoving.value = false;
    };
    /** Puts the label back: the finger turned out to do something else */
    const cancelDrag = () => {
        if (drag && isMoving.value) moves.value = drag.moves;
        endDrag();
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
        const { id, origin, scale } = drag;
        move(id, origin[0] + dx * scale, origin[1] + dy * scale);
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

    const onKeydown = (event: KeyboardEvent, id: string) => {
        const direction = KEYS[event.key];
        const position = getPosition(id);
        if (!direction || !position || drag) return;
        if (!geometry.value?.hasMovableLabels) return;
        event.preventDefault();
        keepLabels();
        const step = KEY_STEP * (event.shiftKey ? 5 : 1);
        move(
            id,
            position[0] + direction[0] * step,
            position[1] + direction[1] * step,
        );
    };

    return {
        moves,
        isMoving: readonly(isMoving),
        /** A finger is on a label */
        hasTarget: () => !!drag,
        cancelDrag,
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
