<template>
    <div
        role="checkbox"
        :aria-checked="packed"
        tabindex="0"
        :class="[
            'trip-packing-item-row flex align-items-center gap-3 py-2 px-2 lg:px-3 border-round-md cursor-pointer select-none',
            { 'trip-packing-item-row--packed': packed },
        ]"
        @click="emit('toggle')"
        @keydown.enter.prevent="emit('toggle')"
        @keydown.space.prevent="emit('toggle')"
    >
        <PrimeCheckbox
            :model-value="packed"
            binary
            tabindex="-1"
            class="pointer-events-none flex-shrink-0"
        />

        <template v-if="gear">
            <GearPhoto
                :gear="gear"
                size="xs"
                :clickable="false"
                class="flex-shrink-0"
            />
            <GearNameWithBrand
                :gear="gear"
                size="md"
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
            class="trip-packing-item-row__qty flex-shrink-0 text-xs lg:text-sm font-medium surface-100 text-color-light border-round-md px-2 py-1 white-space-nowrap"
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
    border-bottom: 1px solid $eg-c-gray-200;
    transition:
        opacity 0.15s ease,
        background-color 0.15s ease;

    &:last-child {
        border-bottom: 0;
    }

    &:hover {
        background-color: $eg-c-primary-lightest;
    }

    &:focus-visible {
        outline: 2px solid $eg-c-primary;
        outline-offset: -2px;
    }

    &--packed {
        opacity: 0.5;

        .gear-name-with-brand__name,
        .trip-packing-item-row__consumable-name {
            text-decoration: line-through;
        }
    }
}
</style>
