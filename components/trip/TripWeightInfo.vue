<template>
    <div class="trip-weight-info">
        <div
            :class="[
                'flex flex-col gap-4 p-3 lg:p-5 bg-surface-card rounded-t-xl',
                { 'rounded-b-xl': !sections.wornGears.categories.length },
            ]"
        >
            <h3
                class="flex justify-between items-baseline text-xl font-semibold text-color"
            >
                <span>{{ $t('LABEL_PACK_WEIGHT') }}</span>
                <span class="tabular-nums">{{
                    formatWeight(sections.packWeight)
                }}</span>
            </h3>
            <WeightBarChart :items="backpackWeightItems" :showLabel="true" />
            <div class="flex flex-col gap-1">
                <div class="bg-surface-subtle/70 px-4 py-2.5 rounded-t-lg">
                    <div
                        class="flex justify-between items-center gap-2 text-base"
                    >
                        <div class="flex items-center gap-2 min-w-0">
                            <span class="text-color-light shrink-0">
                                {{ $t('LABEL_BASE_WEIGHT') }}
                            </span>
                            <WeightTierTag
                                :base-weight="sections.gears.weight"
                                :trip-days="tripDays"
                                size="xs"
                            />
                        </div>
                        <span
                            class="tabular-nums font-medium text-color shrink-0"
                        >
                            {{ formatWeight(sections.gears.weight) }}
                        </span>
                    </div>
                </div>
                <div class="bg-surface-subtle/70 px-4 py-2.5 rounded-b-lg">
                    <div class="flex justify-between items-center text-base">
                        <span class="text-color-light">
                            {{ $t('LABEL_CONSUMABLES') }}
                        </span>
                        <span class="tabular-nums font-medium text-color">
                            {{ formatWeight(sections.consumables.weight) }}
                        </span>
                    </div>
                </div>
            </div>
        </div>
        <div
            v-if="sections.wornGears.categories.length"
            class="flex flex-col gap-4 p-3 lg:p-5 bg-surface-card rounded-b-xl border-t border-surface-border"
        >
            <div class="bg-surface-subtle/70 px-4 py-2.5 rounded-lg">
                <div class="flex justify-between items-center text-base">
                    <span class="text-color-light">
                        {{ $t('LABEL_WORN_GEARS') }}
                    </span>
                    <span class="tabular-nums font-medium text-color">
                        {{ formatWeight(sections.wornGears.weight) }}
                    </span>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import type { TripSections } from '~/composables/use-trip-sections';

const props = withDefaults(
    defineProps<{
        sections: TripSections;
        tripDays?: number;
    }>(),
    {
        tripDays: 0,
    },
);
const i18n = useI18n();
const { formatWeight, gearCategoryToLabel, consumableCategoryToLabel } =
    useLangUtils();
const { getCategoryStyle } = useGearCategoryList();

const backpackWeightItems = computed<WeightBarChartItem[]>(() => {
    const { gears, consumables } = props.sections;
    const items: WeightBarChartItem[] = gears.chartCategories.map(
        ({ category, weight }) => ({
            label: gearCategoryToLabel(category),
            weight,
            color: getCategoryStyle(category).color,
        }),
    );
    if (consumables.weight) {
        items.push({
            label: i18n.t('LABEL_CONSUMABLES'),
            weight: consumables.weight,
            color: constants.COLORS.CONSUMABLES_WEIGHT,
            addBorder: true,
            subItems: consumables.chartCategories
                .map(({ category, weight }) => ({
                    label: consumableCategoryToLabel(category),
                    weight,
                }))
                .sort((a, b) => b.weight - a.weight),
        });
    }
    return items;
});
</script>
