<!--
    Square thumbnails in a row. The slot adds more tiles after them. With
    `highlight`, they show this item instead of the whole photo.
-->
<template>
    <div
        class="grid grid-cols-3 lg:grid-cols-[repeat(3,minmax(0,12rem))] gap-2 lg:gap-3"
    >
        <button
            v-for="({ photo, crop }, index) in tiles"
            :key="photo.id"
            type="button"
            class="relative aspect-square rounded-lg lg:rounded-xl overflow-hidden bg-surface-subtle cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            :aria-label="
                $t('ACTION_VIEW_PHOTO_NUM', {
                    num: index + 1,
                    total: photos.length,
                })
            "
            @click="$emit('open', index)"
        >
            <img
                v-if="crop"
                :src="crop.url"
                alt=""
                loading="lazy"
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
                class="size-full object-cover"
            />
            <span
                v-if="!highlight && photo.tags.length"
                class="absolute bottom-1.5 right-1.5 flex items-center gap-0.5 rounded-full bg-black/60 pl-1 pr-1.5 py-0.5 text-xs text-white tabular-nums"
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

const props = defineProps<{
    photos: ViewerPhoto[];
    /** Crops the photos to this item */
    highlight?: Pick<TripPhotoTag, 'type' | 'itemId'>;
    /** Shows only the first ones */
    limit?: number;
}>();
defineEmits<{ open: [index: number] }>();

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
