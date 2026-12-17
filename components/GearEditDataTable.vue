<template>
    <PrimeDataTable
        :value="sortedGears"
        dataKey="id"
        edit-mode="cell"
        @cell-edit-complete="(e: any) => emit('gear-cell-edit-complete', e)"
        class="p-datatable-hide-thead p-datatable-left-no-padding"
    >
        <!-- desktop -->
        <PrimeColumn field="photo" :header="$t('LABEL_PHOTO')" class="w-12">
            <template #body="{ data }">
                <!-- TODO: extend GearPhoto as GearPhotoEditable -->
                <GearPhotoEditable
                    :gear="data"
                    :size="isLargeScreen ? 'sm' : 'xs'"
                />
            </template>
        </PrimeColumn>
        <PrimeColumn
            field="name"
            :header="$t('LABEL_NAME')"
            :class="['hover:bg-surface-50']"
        >
            <template #body="{ data }">
                <GearNameWithBrand :gear="data">
                    <template #extra-info>
                        <NotInGearsIcon v-if="data.isForOneTrip" />
                        <ArchivedGearTag
                            v-if="data.isArchived"
                            :gear="data"
                            size="xs"
                        />
                    </template>
                </GearNameWithBrand>
            </template>
            <template #editor="{ data, field }">
                <UInput
                    v-model="data[field]"
                    :minlength="constants.LIMIT.minNameLength"
                    :maxlength="constants.LIMIT.maxNameLength"
                    class="w-full"
                />
            </template>
        </PrimeColumn>
        <PrimeColumn
            field="weight"
            :header="$t('LABEL_WEIGHT')"
            :class="['text-right whitespace-nowrap w-32 hover:bg-surface-50']"
        >
            <template #body="{ data }">
                {{ data.weight ? formatWeight(data.weight) : '-' }}
            </template>
            <template #editor="{ data, field }">
                <UFieldGroup class="w-28">
                    <UInputNumber
                        v-model="data[field]"
                        :increment="false"
                        :decrement="false"
                        :format-options="{
                            maximumFractionDigits:
                                constants.LIMIT.maxFractionDigits,
                        }"
                        :min="constants.LIMIT.minWeight"
                        :max="constants.LIMIT.maxWeight"
                        class="w-full"
                        :ui="{ base: 'text-right' }"
                    />
                    <WeightUnitAddon />
                </UFieldGroup>
            </template>
        </PrimeColumn>
    </PrimeDataTable>
</template>

<script setup lang="ts">
const props = defineProps<{
    gears: Gear[];
}>();

const sortedGears = computed(() =>
    dataUtils.getWeightSortedItems<Gear>(props.gears || []),
);

const emit = defineEmits<{
    'gear-cell-edit-complete': [
        {
            data: Gear;
            newValue: any;
            field: string;
        },
    ];
}>();

const { formatWeight } = useLangUtils();
const { isLargeScreen } = useDeviceMeta();
</script>
