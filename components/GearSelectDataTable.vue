<template>
    <div class="overflow-x-auto select-none">
        <table class="w-full border-collapse">
            <thead>
                <tr
                    class="border-b border-surface-border text-left text-sm text-color-light"
                >
                    <th class="py-3 px-3 w-8">
                        <UCheckbox
                            :model-value="isAllEnabledSelected"
                            :disabled="!enabledVisibleGears.length"
                            aria-label="Select all"
                            @update:model-value="toggleSelectAll"
                        />
                    </th>
                    <th
                        v-if="showPhoto && isLargeScreen"
                        class="py-3 px-2 w-12 font-semibold"
                    >
                        {{ $t('LABEL_PHOTO') }}
                    </th>
                    <th class="py-3 px-2 font-semibold">
                        {{ $t('LABEL_NAME') }}
                    </th>
                    <th class="py-3 px-2 text-right w-20 font-semibold">
                        {{ $t('LABEL_WEIGHT') }}
                    </th>
                    <th
                        v-if="isLargeScreen"
                        class="py-3 px-2 w-40 font-semibold"
                    >
                        {{ $t('LABEL_CATEGORY') }}
                    </th>
                    <th v-else class="py-3 px-2 w-8" />
                    <th
                        v-if="additionalFields?.includes('description')"
                        class="py-3 px-2 font-semibold"
                    >
                        {{ $t('LABEL_DESCRIPTION') }}
                    </th>
                    <th
                        v-if="additionalFields?.includes('currency')"
                        class="py-3 px-2 whitespace-nowrap font-semibold"
                    >
                        {{ $t('LABEL_CURRENCY') }}
                    </th>
                    <th
                        v-if="additionalFields?.includes('price')"
                        class="py-3 px-2 text-right whitespace-nowrap font-semibold"
                    >
                        {{ $t('LABEL_PRICE') }}
                    </th>
                    <th
                        v-if="additionalFields?.includes('acquiredDate')"
                        class="py-3 px-2 whitespace-nowrap font-semibold"
                    >
                        {{ $t('LABEL_ACQUIRED_DATE') }}
                    </th>
                </tr>
            </thead>
            <tbody>
                <tr
                    v-for="data in filteredGears"
                    :key="(data as Record<string, any>)[dataKey] ?? data._index"
                    :class="[
                        'border-b border-surface-border last:border-b-0 transition-colors',
                        data.isDisabled
                            ? 'gear-select-data-row--disabled'
                            : selectedSet.has(data._index)
                              ? 'cursor-pointer bg-eg-brown-50 hover:bg-eg-brown-100/70 dark:bg-surface-subtle dark:hover:bg-surface-hover'
                              : 'cursor-pointer hover:bg-eg-brown-50 dark:hover:bg-surface-hover',
                    ]"
                    @click="!data.isDisabled && toggleRow(data._index)"
                >
                    <td class="py-3 px-3 w-8" @click.stop>
                        <UCheckbox
                            :model-value="selectedSet.has(data._index)"
                            :disabled="data.isDisabled"
                            :class="{ invisible: data.isDisabled }"
                            @update:model-value="
                                !data.isDisabled && toggleRow(data._index)
                            "
                        />
                    </td>
                    <!-- hide photo on mobile due to limited space -->
                    <td
                        v-if="showPhoto && isLargeScreen"
                        class="py-3 px-2 w-12"
                    >
                        <GearPhoto
                            :gear="data"
                            :size="isLargeScreen ? 'sm' : 'xs'"
                        />
                    </td>
                    <!-- name -->
                    <td class="py-3 px-2">
                        <GearNameWithBrand :gear="data" />
                    </td>
                    <!-- weight -->
                    <td class="py-3 px-2 text-right w-20">
                        <div class="flex flex-col items-end gap-2">
                            <div>{{ data.formattedWeight }}</div>
                            <div
                                v-if="data.gearHint"
                                class="text-color-light text-sm"
                            >
                                {{ data.gearHint }}
                            </div>
                        </div>
                    </td>
                    <!-- desktop category -->
                    <td v-if="isLargeScreen" class="py-3 px-2 w-40">
                        <CategoryLabel :category="data.category" />
                    </td>
                    <!-- mobile category -->
                    <td v-else class="py-3 px-2 w-8">
                        <GearCategoryAvatar
                            :category="data.category"
                            size="small"
                        />
                    </td>
                    <!-- additional field: description -->
                    <td
                        v-if="additionalFields?.includes('description')"
                        class="py-3 px-2"
                    >
                        <div class="w-40 text-ellipsis">
                            {{ data.description }}
                        </div>
                    </td>
                    <!-- additional field: currency -->
                    <td
                        v-if="additionalFields?.includes('currency')"
                        class="py-3 px-2 whitespace-nowrap"
                    >
                        {{ data.currency }}
                    </td>
                    <!-- additional field: price -->
                    <td
                        v-if="additionalFields?.includes('price')"
                        class="py-3 px-2 text-right whitespace-nowrap"
                    >
                        {{ data.price }}
                    </td>
                    <!-- additional field: acquired date -->
                    <td
                        v-if="additionalFields?.includes('acquiredDate')"
                        class="py-3 px-2 whitespace-nowrap"
                    >
                        {{ data.acquiredDate }}
                    </td>
                </tr>
            </tbody>
        </table>
    </div>
</template>

<script setup lang="ts">
const props = defineProps<{
    selectableGears: Gear[];
    selectedIndices: number[];
    dataKey: string;
    showPhoto?: boolean;
    filters?: Record<string, any>;
    additionalFields?: (keyof Gear)[];
    getIsDisabled?: (gear: Gear) => boolean;
    getGearHint?: (gear: Gear) => string;
}>();
const emit = defineEmits<{
    update: [selectedIndices: number[]];
}>();

const { formatWeight, formatBrand } = useLangUtils();
const { isLargeScreen } = useDeviceMeta();

type FormattedGear = Gear & {
    _index: number;
    formattedBrand: string;
    formattedWeight: string;
    isDisabled: boolean;
    gearHint: string;
};

const formattedGears = computed<FormattedGear[]>(() => {
    return props.selectableGears.map((gear, index) => ({
        ...gear,
        _index: index,
        formattedBrand: gear.brand ? formatBrand(gear.brand) : '',
        formattedWeight: gear.weight ? formatWeight(gear.weight) : '-',
        isDisabled: !!props.getIsDisabled?.(gear),
        gearHint: props.getGearHint?.(gear) || '',
    }));
});

const filteredGears = computed<FormattedGear[]>(() => {
    const query = String(props.filters?.global?.value ?? '')
        .trim()
        .toLowerCase();
    if (!query) return formattedGears.value;
    return formattedGears.value.filter(
        (gear) =>
            gear.name.toLowerCase().includes(query) ||
            gear.formattedBrand.toLowerCase().includes(query),
    );
});

const selectedSet = computed(() => new Set(props.selectedIndices));

const enabledVisibleGears = computed(() =>
    filteredGears.value.filter((gear) => !gear.isDisabled),
);

const isAllEnabledSelected = computed(
    () =>
        enabledVisibleGears.value.length > 0 &&
        enabledVisibleGears.value.every((gear) =>
            selectedSet.value.has(gear._index),
        ),
);

const toggleRow = (index: number) => {
    const next = new Set(props.selectedIndices);
    if (next.has(index)) {
        next.delete(index);
    } else {
        next.add(index);
    }
    emit('update', Array.from(next));
};

const toggleSelectAll = (checked: boolean | 'indeterminate') => {
    const next = new Set(props.selectedIndices);
    if (checked) {
        for (const gear of enabledVisibleGears.value) {
            next.add(gear._index);
        }
    } else {
        for (const gear of enabledVisibleGears.value) {
            next.delete(gear._index);
        }
    }
    emit('update', Array.from(next));
};
</script>

<style lang="scss">
.gear-select-data-row--disabled {
    opacity: 0.5;
    pointer-events: none;
}
</style>
