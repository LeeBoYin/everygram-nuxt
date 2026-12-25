<!--
    Square thumbnails in a row. The slot adds more tiles after them. With
    `highlight`, they show this item instead of the whole photo. With
    `sortable`, they can be dragged into another order: after a long press on a
    touch screen.
-->
<template>
    <div ref="listRef" :class="['grid', GRID_CLASSES[size]]">
        <button
            v-for="({ photo, crop }, index) in tiles"
            :key="photo.id"
            type="button"
            class="relative aspect-square rounded-lg lg:rounded-xl overflow-hidden bg-surface-subtle after:absolute after:inset-0 after:rounded-[inherit] after:ring-1 after:ring-inset after:ring-black/10 dark:after:ring-white/15 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            :class="{
                'touch-pan-y select-none [-webkit-touch-callout:none]': canSort,
                'z-10 shadow-lg cursor-grabbing': dragFrom === index,
            }"
            :aria-label="
                $t('ACTION_VIEW_PHOTO_NUM', {
                    num: index + 1,
                    total: photos.length,
                })
            "
            :style="getRowStyle(index)"
            v-on="canSort ? getDragListeners(index) : {}"
            @click="$emit('open', index)"
        >
            <img
                v-if="crop"
                :src="crop.url"
                alt=""
                loading="lazy"
                draggable="false"
                class="absolute max-w-none"
                :style="crop.style"
            />
            <img
                v-else
                :src="photo.thumbnail.url"
                :width="photo.thumbnail.width"
                :height="photo.thumbnail.height"
                alt=""
                loading="lazy"
                draggable="false"
                class="size-full object-cover"
            />
            <span
                v-if="!highlight && photo.tags.length"
                :class="
                    size === 'sm' ? 'bottom-1 right-1' : 'bottom-1.5 right-1.5'
                "
                class="absolute flex items-center gap-0.5 rounded-full bg-black/60 pl-1 pr-1.5 py-0.5 text-xs text-white tabular-nums"
            >
                <UIcon
                    name="i-material-symbols-light-sell-outline"
                    class="size-4"
                />
                {{ photo.tags.length }}
            </span>
        </button>
        <slot />
    </div>
</template>

<script setup lang="ts">
import type { ViewerPhoto } from '~/composables/use-photo-tag-labels';
import { getItemCrop } from '~/utils/photo-shapes';
import { isTagOf } from '~/utils/photo-tags';

const props = withDefaults(
    defineProps<{
        photos: ViewerPhoto[];
        /** `sm` and `md` stay small on every screen */
        size?: 'sm' | 'md' | 'lg';
        /** Crops the photos to this item */
        highlight?: Pick<TripPhotoTag, 'type' | 'itemId'>;
        /** Shows only the first ones */
        limit?: number;
        sortable?: boolean;
    }>(),
    { size: 'lg' },
);
const emit = defineEmits<{
    open: [index: number];
    sort: [from: number, to: number];
}>();

const canSort = computed(() => props.sortable && props.photos.length > 1);
const listRef = ref<HTMLElement | null>(null);
const {
    from: dragFrom,
    onPointerdown,
    onTouchmove,
    getRowStyle,
} = useDragSort({
    listRef,
    axis: 'x',
    getCount: () => props.photos.length,
    isHandleClickable: true,
    onSort: (from, to) => emit('sort', from, to),
});
const getDragListeners = (index: number) => ({
    pointerdown: (event: PointerEvent) => onPointerdown(event, index),
    touchmove: onTouchmove,
    // a long press is for dragging, not for the menu of the image
    contextmenu: (event: Event) => {
        if ((event as PointerEvent).pointerType !== 'mouse') {
            event.preventDefault();
        }
    },
});

const GRID_CLASSES = {
    sm: 'grid-cols-[repeat(3,4.5rem)] gap-2',
    md: 'grid-cols-[repeat(3,6rem)] gap-2',
    lg: 'grid-cols-3 lg:grid-cols-[repeat(3,minmax(0,12rem))] gap-2 lg:gap-3',
};

// of the photo: a smaller part of the thumbnail would be blurry
const MIN_THUMBNAIL_CROP = 0.5;

const getCrop = ({ image, thumbnail, tags }: ViewerPhoto) => {
    const { highlight } = props;
    if (!highlight) return undefined;
    const crop = getItemCrop(
        tags.filter((tag) => isTagOf(tag, highlight)),
        image,
    );
    if (!crop) return undefined;
    const isLarge =
        crop.width < Math.min(image.width, image.height) * MIN_THUMBNAIL_CROP;
    return {
        url: (isLarge ? image : thumbnail).url,
        style: {
            left: `${(-crop.left / crop.width) * 100}%`,
            top: `${(-crop.top / crop.height) * 100}%`,
            width: `${(image.width / crop.width) * 100}%`,
            height: `${(image.height / crop.height) * 100}%`,
        },
    };
};
const tiles = computed(() =>
    props.photos
        .slice(0, props.limit)
        .map((photo) => ({ photo, crop: getCrop(photo) })),
);
</script>
