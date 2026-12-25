<!--
    One photo of `PhotoLightbox`, as large as fits, with its tags. Two fingers
    zoom it. The tags keep their size, so there is more space between them.
-->
<template>
    <div
        ref="box"
        class="relative size-full overflow-hidden"
        @click.capture="onClickCapture"
        @click="!isEditing && $emit('clickPhoto')"
    >
        <div
            class="absolute bg-surface-subtle"
            :class="{ 'cursor-crosshair': isEditing }"
            :style="{
                left: `${rect.left}px`,
                top: `${rect.top}px`,
                width: `${rect.width}px`,
                height: `${rect.height}px`,
            }"
            @click="onClick"
        >
            <!-- shows until the large one is loaded -->
            <img
                :src="photo.thumbnail.url"
                alt=""
                class="absolute inset-0 size-full"
                draggable="false"
            />
            <img
                v-if="hasBeenActive"
                :src="photo.image.url"
                :alt="alt"
                class="absolute inset-0 size-full"
                draggable="false"
            />
            <!-- a place can't be chosen with the keyboard: move the tag afterwards -->
            <UButton
                v-if="isEditing"
                color="neutral"
                icon="i-material-symbols-light-sell-outline"
                :label="$t('ACTION_TAG_GEARS')"
                class="sr-only focus-visible:not-sr-only focus-visible:absolute focus-visible:top-3 focus-visible:left-3 focus-visible:z-20"
                @click.stop="$emit('place', { x: 0.5, y: 0.5 })"
            />
            <PhotoTagLayer
                v-if="rect.width && (showTags || isEditing)"
                :tags="photo.tags"
                :width="rect.width"
                :height="rect.height"
                :is-editing="isEditing"
                :highlight="highlight"
                :is-compact="isCompact"
                :selected-id="selectedId"
                :removable="removable"
                :is-pinching="gesture?.type === 'pinch'"
                @move="(tag, position) => $emit('move', tag, position)"
                @remove="$emit('remove', $event)"
                @select="$emit('select', $event)"
            />
            <span
                v-if="pendingPosition"
                data-photo-tag-pending
                class="absolute size-3 -translate-1/2 rounded-full bg-white ring-4 ring-secondary animate-pulse pointer-events-none"
                :style="{
                    left: `${pendingPosition.x * 100}%`,
                    top: `${pendingPosition.y * 100}%`,
                }"
            />
        </div>
    </div>
</template>

<script setup lang="ts">
import type {
    ViewerPhoto,
    ViewerTag,
} from '~/composables/use-photo-tag-labels';
import { getContainedRect, toTagPosition, type Rect } from '~/utils/photo-tags';
import { MAX_ZOOM, zoomRect } from '~/utils/photo-zoom';

type Position = { x: number; y: number };

const props = defineProps<{
    photo: ViewerPhoto;
    alt: string;
    isActive: boolean;
    showTags: boolean;
    isEditing?: boolean;
    /** On a phone */
    isCompact?: boolean;
    selectedId?: string;
    /** The selected tag has a button to delete it */
    removable?: boolean;
    highlight?: Pick<TripPhotoTag, 'type' | 'itemId'>;
    /** Where a tag is going to be added */
    pendingPosition?: Position;
}>();
const emit = defineEmits<{
    place: [position: Position];
    move: [tag: ViewerTag, position: Position];
    remove: [tag: ViewerTag];
    select: [tag?: ViewerTag];
    /** Not on a tag */
    clickPhoto: [];
    /** Zoomed, or being zoomed: fingers don't switch photos */
    zoom: [isZoomed: boolean];
}>();

// saves traffic: large photos only load when they are looked at
const hasBeenActive = ref(false);
watch(
    [() => props.photo.id, () => props.isActive],
    ([id, isActive], [oldId]) => {
        if (isActive || id !== oldId) hasBeenActive.value = isActive;
    },
    { immediate: true },
);

const box = useTemplateRef('box');
const boxSize = ref({ width: 0, height: 0 });
watch(box, (element, _, onCleanup) => {
    if (!element) return;
    const observer = new ResizeObserver(() => {
        boxSize.value = {
            width: element.clientWidth,
            height: element.clientHeight,
        };
    });
    observer.observe(element);
    onCleanup(() => observer.disconnect());
});
const baseRect = computed(() =>
    getContainedRect(boxSize.value, props.photo.image),
);

// touch events: pointer events end as soon as the browser scrolls
const zoomedRect = ref<Rect>();
const rect = computed(() => zoomedRect.value ?? baseRect.value);
const scale = computed(() =>
    baseRect.value.width ? rect.value.width / baseRect.value.width : 1,
);
type Gesture = {
    type: 'pinch' | 'pan';
    from: Position;
    distance: number;
    rect: Rect;
    scale: number;
};
const gesture = shallowRef<Gesture>();
const MIN_SHOWN_ZOOM = 1.05;
const PAN_DISTANCE = 6;
const CLICK_DELAY = 400; // of the click some browsers still send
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
        startGesture(event, 'pinch');
    } else if (event.touches.length === 1 && zoomedRect.value) {
        // tags are dragged while editing
        const target = event.target as Element;
        if (props.isEditing && target.closest('.photo-tag')) return;
        startGesture(event, 'pan');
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
watch([() => props.photo.id, () => props.isActive, boxSize], resetZoom);
const isZoomed = computed(
    () => !!zoomedRect.value || gesture.value?.type === 'pinch',
);
watch(isZoomed, (value) => emit('zoom', value));

// moving the photo is not a click on it
const onClickCapture = (event: MouseEvent) => {
    if (Date.now() - movedAt < CLICK_DELAY) event.stopPropagation();
};

const onClick = (event: MouseEvent) => {
    if (!props.isEditing) return;
    emit('select');
    const { left, top } = (
        event.currentTarget as HTMLElement
    ).getBoundingClientRect();
    emit(
        'place',
        toTagPosition(
            { x: event.clientX - left, y: event.clientY - top },
            rect.value,
        ),
    );
};
</script>
