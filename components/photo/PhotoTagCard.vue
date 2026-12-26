<!--
    What is tagged: its photo, full name and weight. Over a photo, always dark.
    Has to be positioned by the parent.
-->
<template>
    <div
        class="photo-tag-card flex items-center gap-3 p-3 rounded-2xl bg-surface-card ring-1 ring-surface-border shadow-lg"
        role="status"
    >
        <GearPhoto
            v-if="tag.gear"
            :gear="tag.gear"
            :clickable="false"
            class="shrink-0"
        />
        <span v-else class="grid place-items-center size-12 shrink-0">
            <ConsumableCategoryAvatar
                :category="tag.consumable?.category"
                size="medium"
            />
        </span>
        <span class="flex-1 min-w-0 text-left">
            <span v-if="tag.brand" class="block text-sm text-color-light">
                {{ tag.brand }}
            </span>
            <span class="block text-base text-color wrap-break-word">
                {{ tag.name }}
            </span>
        </span>
        <span class="shrink-0 text-base text-color-light tabular-nums">
            {{ tag.weight }}
        </span>
        <!-- sticks out of the corner; a finger needs more space than it shows -->
        <UTooltip
            v-if="removable"
            :text="$t('ACTION_REMOVE_THIS_TAG')"
            :content="{ side: 'top' }"
        >
            <button
                type="button"
                class="absolute -top-2.5 -right-2.5 grid place-items-center size-7 rounded-full bg-black ring-1 ring-white/30 text-white cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-white after:absolute after:-inset-2"
                :aria-label="$t('ACTION_REMOVE_TAG', { name: tag.name })"
                @click="$emit('remove')"
            >
                <UIcon
                    name="i-material-symbols-light-remove-rounded"
                    class="size-5"
                />
            </button>
        </UTooltip>
    </div>
</template>

<script setup lang="ts">
import type { ViewerTag } from '~/composables/use-photo-tag-labels';

defineProps<{
    tag: ViewerTag;
    /** The tag can be deleted: with a button on the corner */ removable?: boolean;
}>();
defineEmits<{ remove: [] }>();
</script>
