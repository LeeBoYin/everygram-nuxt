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
            class="gear-name-with-brand__name text-base font-medium text-color group-hover:text-eg-blue-700 dark:group-hover:text-[#9eb2c9] line-clamp-1 leading-snug transition-colors"
        >
            {{ gear.name }}
            <slot name="extra-info" />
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

<style lang="scss">
.gear-name-with-brand {
    // add a gap between name and extra-info
    &__name > :last-child {
        margin-left: 0.5rem;
    }
}
</style>
