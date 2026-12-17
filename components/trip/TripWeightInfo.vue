<template>
    <div class="trip-weight-info">
        <div
            :class="[
                'flex flex-col gap-4 p-4 lg:p-5 bg-surface-card lg:rounded-t-xl',
                { 'lg:rounded-b-xl': !wornGears.length },
            ]"
        >
            <h3 class="flex justify-between items-baseline text-lg font-semibold text-color">
                <span>{{ $t('LABEL_PACK_WEIGHT') }}</span>
                <span class="tabular-nums">{{ formatWeight(backpackWeight) }}</span>
            </h3>
            <WeightBarChart :items="backpackWeightItems" :showLabel="true" />
            <div class="flex flex-col gap-1">
                <div class="bg-surface-subtle/70 px-4 py-2.5 rounded-t-lg">
                    <div class="flex justify-between items-center text-base">
                        <span class="text-color-light">
                            {{ $t('LABEL_BASE_WEIGHT') }}
                        </span>
                        <span class="tabular-nums font-medium text-color">
                            {{ formatWeight(gearsWeight) }}
                        </span>
                    </div>
                </div>
                <div class="bg-surface-subtle/70 px-4 py-2.5 rounded-b-lg">
                    <div class="flex justify-between items-center text-base">
                        <span class="text-color-light">
                            {{ $t('LABEL_CONSUMABLES') }}
                        </span>
                        <span class="tabular-nums font-medium text-color">
                            {{ formatWeight(consumablesWeight) }}
                        </span>
                    </div>
                </div>
            </div>
        </div>
        <div
            v-if="wornGears.length"
            class="flex flex-col gap-4 p-4 lg:p-5 bg-surface-card lg:rounded-b-xl border-t border-surface-border"
        >
            <div class="bg-surface-subtle/70 px-4 py-2.5 rounded-lg">
                <div class="flex justify-between items-center text-base">
                    <span class="text-color-light">
                        {{ $t('LABEL_WORN_GEARS') }}
                    </span>
                    <span class="tabular-nums font-medium text-color">
                        {{ formatWeight(wornGearsWeight) }}
                    </span>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { mapValues as _mapValues, sumBy as _sumBy } from 'lodash-es';
const props = defineProps<{
    gears: GearWithQuantity[];
    wornGears: GearWithQuantity[];
    consumables: Consumable[];
}>();
const i18n = useI18n();
const { formatWeight, gearCategoryToLabel, consumableCategoryToLabel } =
    useLangUtils();

// consumables
const consumablesByCategory = computed(() =>
    dataUtils.groupConsumablesByCategory(props.consumables),
);
const consumableWeightByCategory = computed(() =>
    _mapValues(consumablesByCategory.value, (consumables) =>
        _sumBy(consumables, dataUtils.getConsumableWeight),
    ),
);
const consumablesWeightItems = computed<WeightBarChartSubItem[]>(() =>
    Object.entries(consumableWeightByCategory.value)
        .map(([category, weight]) => ({
            label: consumableCategoryToLabel(category as ConsumableCategory),
            weight,
        }))
        .sort((a, b) => b.weight - a.weight),
);
const consumablesWeight = computed(() =>
    _sumBy(props.consumables, dataUtils.getConsumableWeight),
);

// gears
const gearsByCategory = computed(() =>
    dataUtils.groupGearsByCategory(props.gears),
);
const gearWeightByCategory = computed(() =>
    _mapValues(gearsByCategory.value, (gears) =>
        _sumBy(gears, (gear) => (+gear.weight || 0) * gear.quantity),
    ),
);
const gearsWeight = computed(() =>
    _sumBy(props.gears, (gear) => (+gear.weight || 0) * gear.quantity),
);

// backpack weight
const backpackWeight = computed(
    () => gearsWeight.value + consumablesWeight.value,
);
const backpackWeightItems = computed<WeightBarChartItem[]>(() => [
    ...Object.entries(gearWeightByCategory.value).map(([category, weight]) => ({
        label: gearCategoryToLabel(category as GearCategory),
        weight,
        color: constants.GEAR_CATEGORIES[category as GearCategory].color,
    })),
    ...(consumablesWeight.value
        ? [
              {
                  label: i18n.t('LABEL_CONSUMABLES'),
                  weight: consumablesWeight.value,
                  color: constants.COLORS.CONSUMABLES_WEIGHT,
                  addBorder: true,
                  subItems: consumablesWeightItems.value,
              },
          ]
        : []),
]);

// worn gears
const wornGearsWeight = computed(() =>
    _sumBy(props.wornGears, (gear) => (+gear.weight || 0) * gear.quantity),
);
</script>

<style lang="scss">
@import '~/assets/theme/_breakpoints.scss';
.trip-weight-info {
    margin: 0 calc(-1 * var(--page-container-padding));
    @media (min-width: $lg) {
        margin: 0;
    }
}
</style>
