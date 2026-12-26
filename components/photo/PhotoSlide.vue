<!--
    One photo of `PhotoLightbox`, as large as fits, with its tags. Two fingers
    zoom it. The tags keep their size, so there is more space between them.
-->
<template>
    <div
        ref="box"
        class="relative size-full overflow-hidden"
        @click.capture="onClickCapture"
        @click="onClickBox"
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
                :is-pinching="isPinching"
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
import { getContainedRect, toTagPosition } from '~/utils/photo-tags';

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

const { rect, isZoomed, isPinching, resetZoom, onClickCapture } = usePinchZoom({
    box,
    boxSize,
    baseRect,
    // tags are dragged while editing
    canPan: ({ target }) =>
        !props.isEditing || !(target as Element).closest('.photo-tag'),
});
watch([() => props.photo.id, () => props.isActive, boxSize], resetZoom);
watch(isZoomed, (value) => emit('zoom', value));

// a phone shows the card of a tag below the photo: the first tap closes it
const isCardOpen = () => !!props.isCompact && !!props.selectedId;
const onClickBox = () => {
    if (!props.isEditing) emit('clickPhoto');
    else if (isCardOpen()) emit('select');
};
const onClick = (event: MouseEvent) => {
    if (!props.isEditing || isCardOpen()) return;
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
