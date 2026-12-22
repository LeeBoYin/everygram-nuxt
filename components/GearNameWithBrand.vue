<template>
    <div class="gear-name-with-brand flex flex-col min-w-0 gap-1">
        <!-- brand -->
        <div
            v-if="gear.brand"
            class="text-sm text-color-light line-clamp-1 leading-snug"
        >
            {{ formatBrand(gear.brand) }}
        </div>
        <!-- name -->
        <div
            class="gear-name-with-brand__name text-base font-medium text-color group-hover:text-eg-blue-700 dark:group-hover:text-[#9eb2c9] flex items-center gap-2 min-w-0 leading-snug transition-colors"
        >
            <!-- only the name is truncated, so the ellipsis stays before the tags -->
            <span class="min-w-0 line-clamp-1">{{ gear.name }}</span>
            <span class="flex shrink-0 items-center gap-2 empty:hidden">
                <slot name="extra-info" />
            </span>
        </div>
        <!-- description -->
        <div
            v-if="!hideDescription && gear.description"
            class="text-sm text-color-light leading-relaxed"
            :class="
                compactDescription
                    ? 'line-clamp-1 sm:line-clamp-2'
                    : 'line-clamp-2'
            "
        >
            {{ gear.description }}
        </div>
    </div>
</template>

<script setup lang="ts">
defineProps<{
    gear: Gear;
    size?: 'md' | 'lg';
    hideDescription?: boolean;
    compactDescription?: boolean;
}>();
const { formatBrand } = useLangUtils();
</script>
