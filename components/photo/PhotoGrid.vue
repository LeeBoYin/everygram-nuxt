<!-- Square thumbnails in a row. The slot adds more tiles after them. -->
<template>
    <div
        class="grid grid-cols-3 lg:grid-cols-[repeat(3,minmax(0,12rem))] gap-2 lg:gap-3"
    >
        <button
            v-for="(photo, index) in photos"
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
                :src="photo.thumbnail.url"
                :width="photo.thumbnail.width"
                :height="photo.thumbnail.height"
                alt=""
                loading="lazy"
                class="size-full object-cover"
            />
            <span
                v-if="photo.tags.length"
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

defineProps<{ photos: ViewerPhoto[] }>();
defineEmits<{ open: [index: number] }>();
</script>
