<template>
    <div
        v-sticky-near-top="sticky"
        :class="[
            'category-header flex items-center gap-4',
            { 'sticky z-10': sticky },
            { 'surface-glass': sticky && stickyTheme === 'surface-glass' },
            {
                'category-header--app-background':
                    sticky && stickyTheme === 'app-background',
            },
        ]"
    >
        <!-- the title lines up with the content indented below (pl-12) -->
        <div class="flex-1 flex items-center gap-2 lg:gap-4">
            <template v-if="isGearCategory">
                <GearCategoryAvatar
                    :category="gearCategory"
                    :size="isLargeScreen ? 'medium' : 'small'"
                />
                <h3
                    class="lg:-ml-[0.2rem] text-base lg:text-lg font-semibold text-color"
                >
                    {{ gearCategoryToLabel(category as GearCategory) }}
                </h3>
            </template>
            <template v-else>
                <ConsumableCategoryAvatar
                    :category="consumableCategory"
                    :size="isLargeScreen ? 'medium' : 'small'"
                />
                <h3
                    class="lg:-ml-[0.2rem] text-base lg:text-lg font-semibold text-color"
                >
                    {{
                        consumableCategoryToLabel(
                            category as ConsumableCategory,
                        )
                    }}
                </h3>
            </template>
            <template v-if="weight !== undefined">
                <DashedLine />
                <div class="text-color-light">
                    {{ formatWeight(weight) }}
                </div>
            </template>
            <DashedLine v-else-if="showDashedLine" />
        </div>
        <slot name="actions" />
    </div>
</template>

<script setup lang="ts">
const props = defineProps<{
    category: GearCategory | ConsumableCategory;
    weight?: number;
    showDashedLine?: boolean;
    sticky?: boolean;
    stickyTheme?: 'surface-glass' | 'app-background';
}>();

const { gearCategoryToLabel, consumableCategoryToLabel, formatWeight } =
    useLangUtils();
const { isLargeScreen } = useDeviceMeta();

// an unknown one is a gear category the user created, or deleted
const isGearCategory = computed(
    () =>
        constants.GEAR_CATEGORY_KEYS.includes(
            props.category as DefaultGearCategory,
        ) ||
        !constants.CONSUMABLE_CATEGORY_KEYS.includes(
            props.category as ConsumableCategory,
        ),
);
const gearCategory = computed(() => props.category as GearCategory);
const consumableCategory = computed(() => props.category as ConsumableCategory);
</script>

<style lang="scss">
.category-header {
    top: var(--sticky-header-offset, var(--app-header-height));
    transition: top 0.3s cubic-bezier(0, 0, 0.2, 1);
    &--app-background {
        background-color: var(--app-background-color);
    }
}
</style>
