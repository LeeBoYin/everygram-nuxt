<!-- A gear card to select, in the color of its category when it is selected -->
<template>
    <div
        role="checkbox"
        tabindex="0"
        :aria-checked="selected"
        :aria-label="gear.name"
        class="group/select relative h-full rounded-xl cursor-pointer select-none scroll-my-24 outline-none focus-visible:ring-2 focus-visible:ring-secondary"
        @click="$emit('toggle')"
        @keydown.space.prevent="$emit('toggle')"
        @keydown.enter.prevent="$emit('toggle')"
    >
        <GearCardHorizontal
            :gear="gear"
            :class="{ 'gear-card-horizontal--selected': selected }"
            :style="
                selected
                    ? {
                          ...getSelectedStyle(gear.category),
                          '--category-color': getCategoryStyle(gear.category)
                              .color,
                      }
                    : undefined
            "
        >
            <!-- keeps the name clear of the check mark -->
            <template #actions><span class="block size-5" /></template>
            <template #info-left>
                <slot name="info-left" />
            </template>
            <template #info-right>
                <slot name="info-right" />
            </template>
        </GearCardHorizontal>
        <span aria-hidden="true" class="absolute top-0 right-0 p-2 lg:p-3">
            <span
                :class="[
                    'flex items-center justify-center size-5 rounded-full transition duration-200',
                    selected
                        ? 'text-white'
                        : 'bg-surface-border text-color-light opacity-0 group-hover/select:opacity-100 group-focus-visible/select:opacity-100',
                ]"
                :style="
                    selected
                        ? {
                              backgroundColor: getCategoryStyle(gear.category)
                                  .color,
                          }
                        : undefined
                "
            >
                <UIcon
                    name="i-material-symbols-light-check-rounded"
                    class="size-4"
                />
            </span>
        </span>
    </div>
</template>

<script lang="ts" setup>
defineProps<{
    gear: Gear;
    selected: boolean;
}>();
defineEmits<{
    toggle: [];
}>();

const { getCategoryStyle, getSelectedStyle } = useGearCategoryList();
</script>

<style lang="scss">
.gear-card-horizontal--selected {
    .gear-photo {
        background-color: var(--surface-card);
    }
    // the line above the bottom row, visible on the color of the category
    > .border-t {
        border-color: color-mix(
            in srgb,
            var(--category-color) 30%,
            transparent
        );
    }
}
</style>
