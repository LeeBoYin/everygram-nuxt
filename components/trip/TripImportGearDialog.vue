<!-- Adds the gear and consumables of another trip to this one -->
<template>
    <UModal
        v-model:open="isOpen"
        :title="$t('ACTION_IMPORT_TRIP_GEARS')"
        :ui="{ content: 'sm:max-w-[30rem]' }"
        :dismissible="!isSaving"
    >
        <template #body>
            <div class="flex flex-col gap-4">
                <FormField :label="$t('LABEL_SELECT_TRIP')">
                    <USelect
                        v-model="sourceId"
                        :items="tripOptions"
                        size="lg"
                        class="w-full"
                    />
                </FormField>
                <FormField :label="$t('LABEL_IMPORT_CONTENT')">
                    <div
                        class="bg-surface-subtle/70 rounded-xl p-4 flex flex-col gap-4"
                    >
                        <div
                            v-for="row in rows"
                            :key="row.key"
                            class="flex items-center justify-between gap-2"
                        >
                            <UCheckbox
                                v-model="include[row.key]"
                                :label="$t(row.label)"
                                :disabled="!row.available"
                            />
                            <span class="text-sm text-color-light">
                                {{
                                    $t(
                                        row.countKey,
                                        { num: row.count },
                                        row.count,
                                    )
                                }}
                            </span>
                        </div>
                        <template v-if="summary.archivedGearsCount > 0">
                            <HorizontalLine />
                            <div
                                class="flex items-center justify-between gap-2"
                            >
                                <UCheckbox
                                    v-model="include.archived"
                                    :label="$t('LABEL_INCLUDE_ARCHIVED_GEARS')"
                                />
                                <span class="text-sm text-color-light">
                                    {{
                                        $t(
                                            'INFO_GEAR_NUM',
                                            { num: summary.archivedGearsCount },
                                            summary.archivedGearsCount,
                                        )
                                    }}
                                </span>
                            </div>
                        </template>
                    </div>
                </FormField>
                <HintInfo
                    v-if="summary.oneTripGearsCount > 0"
                    :description="
                        $t(
                            'INFO_CLONE_SKIP_ONE_TRIP_GEARS',
                            { num: summary.oneTripGearsCount },
                            summary.oneTripGearsCount,
                        )
                    "
                    size="xs"
                />
            </div>
        </template>
        <template #footer>
            <div class="flex justify-end gap-2.5 w-full">
                <UButton
                    color="neutral"
                    variant="ghost"
                    :label="$t('ACTION_CANCEL')"
                    :disabled="isSaving"
                    @click="isOpen = false"
                />
                <UButton
                    color="secondary"
                    :label="$t('ACTION_IMPORT')"
                    :loading="isSaving"
                    :disabled="!hasSomething"
                    @click="onSubmit"
                />
            </div>
        </template>
    </UModal>
</template>

<script setup lang="ts">
const props = defineProps<{
    trip: Trip;
    /** The trips to import from, not this one */
    sources: Trip[];
}>();
const isOpen = defineModel<boolean>('open', { required: true });
const emit = defineEmits<{ imported: [] }>();

const userTripsStore = useUserTripsStore();
const { gearMap } = storeToRefs(useUserGearsStore());
const { errorToast } = useErrorToast();

const sourceId = ref<string>();
const source = computed(() =>
    props.sources.find(({ id }) => id === sourceId.value),
);
const tripOptions = computed(() =>
    props.sources.map(({ id, title, startDate }) => ({
        value: id,
        label: startDate ? `${title} (${startDate})` : title,
    })),
);

const include = reactive({
    gears: true,
    wornGears: true,
    consumables: true,
    archived: false,
});
// only what is not in this trip yet
const summary = computed(() =>
    tripClone.analyzeTripCloneSource(
        source.value
            ? tripClone.withoutGearsOf(source.value, props.trip)
            : ({} as Trip),
        gearMap.value,
    ),
);
const rows = computed(() => {
    const {
        baseGearsCount,
        archivedBaseGearsCount,
        wornGearsCount,
        archivedWornGearsCount,
        consumablesCount,
    } = summary.value;
    const archived = include.archived ? 1 : 0;
    const base = baseGearsCount + archived * archivedBaseGearsCount;
    const worn = wornGearsCount + archived * archivedWornGearsCount;
    return [
        {
            key: 'gears' as const,
            label: 'LABEL_GEARS',
            countKey: 'INFO_GEAR_NUM',
            count: base,
            available: baseGearsCount + archivedBaseGearsCount > 0,
        },
        {
            key: 'wornGears' as const,
            label: 'LABEL_WORN_GEARS',
            countKey: 'INFO_GEAR_NUM',
            count: worn,
            available: wornGearsCount + archivedWornGearsCount > 0,
        },
        {
            key: 'consumables' as const,
            label: 'LABEL_CONSUMABLES',
            countKey: 'INFO_ITEM_NUM',
            count: consumablesCount,
            available: consumablesCount > 0,
        },
    ];
});
const hasSomething = computed(() =>
    rows.value.some(({ key, count }) => include[key] && count > 0),
);

watch(isOpen, (open) => {
    if (!open) return;
    sourceId.value = props.sources[0]?.id;
    Object.assign(include, {
        gears: true,
        wornGears: true,
        consumables: true,
        archived: false,
    });
});

const isSaving = ref(false);
const onSubmit = async () => {
    if (!source.value) return;
    try {
        isSaving.value = true;
        await userTripsStore.updateTrip({
            id: props.trip.id,
            tripData: tripClone.buildImportedTripData(
                source.value,
                props.trip,
                gearMap.value,
                {
                    includeBaseGears: include.gears,
                    includeWornGears: include.wornGears,
                    includeConsumables: include.consumables,
                    includeArchivedGears: include.archived,
                },
            ) as EditingTrip,
        });
        emit('imported');
        isOpen.value = false;
    } catch (error) {
        errorToast('Failed to import gear', error);
    } finally {
        isSaving.value = false;
    }
};
</script>
