<template>
    <div
        role="checkbox"
        :aria-checked="packed"
        tabindex="0"
        :class="[
            'trip-packing-item-row flex items-center gap-4 py-2 px-2 lg:px-4 rounded-md cursor-pointer select-none',
            { 'trip-packing-item-row--packed': packed },
        ]"
        @click="emit('toggle')"
        @keydown.enter.prevent="emit('toggle')"
        @keydown.space.prevent="emit('toggle')"
    >
        <UCheckbox
            :model-value="packed"
            tabindex="-1"
            class="pointer-events-none shrink-0"
        />

        <template v-if="gear">
            <GearPhoto
                :gear="gear"
                size="xs"
                :clickable="false"
                class="shrink-0"
            />
            <GearNameWithBrand
                :gear="gear"
                size="md"
                hide-description
                class="flex-1 min-w-0 trip-packing-item-row__content"
            />
        </template>
        <template v-else>
            <div
                class="trip-packing-item-row__consumable-name flex-1 min-w-0 text-sm lg:text-base line-clamp-2"
            >
                {{ name }}
            </div>
        </template>

        <div
            v-if="quantity && quantity > 1"
            class="trip-packing-item-row__qty shrink-0 text-sm font-medium bg-surface-subtle text-color-light rounded-md px-1.5 py-0.5 whitespace-nowrap"
        >
            x {{ quantity }}
        </div>
    </div>
</template>

<script setup lang="ts">
defineProps<{
    packed: boolean;
    gear?: Gear;
    name?: string;
    quantity?: number;
}>();

const emit = defineEmits<{
    toggle: [];
}>();
</script>

<style lang="scss">
@import '~/assets/theme/_eg-colors.scss';

.trip-packing-item-row {
    min-height: 3.5rem;
    border-bottom: 1px solid var(--surface-border);
    transition:
        opacity 0.15s ease,
        background-color 0.15s ease;

    &:last-child {
        border-bottom: 0;
    }

    &:hover {
        background-color: var(--surface-hover);
    }

    &:focus-visible {
        outline: 2px solid var(--primary-color);
        outline-offset: -2px;
    }

    &--packed {
        opacity: 0.55;
    }
}
</style>
