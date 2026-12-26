<template>
    <UModal
        :open="isOpen"
        :title="$t('ACTION_CLONE_TRIP')"
        :ui="{ content: 'sm:max-w-[30rem]' }"
        :dismissible="!isSaving"
        @update:open="(value: boolean) => !value && requestClose()"
    >
        <template v-if="isOpen && cloningTrip" #body>
            <div class="flex flex-col">
                <!-- Source trip indicator -->
                <div
                    class="flex items-center gap-2 text-sm text-color-light mb-4"
                >
                    <UIcon
                        name="i-material-symbols-light-content-copy-outline-rounded"
                        class="size-4 shrink-0 text-color-lighter"
                    />
                    <span class="truncate">
                        {{
                            $t('INFO_CLONE_TRIP_FROM', {
                                tripName: cloningTrip.title,
                            })
                        }}
                    </span>
                </div>

                <TripTitleAndDateFields
                    v-model:title="formState.title"
                    v-model:date-mode="formState.dateMode"
                    v-model:start-date="formState.startDate"
                    v-model:end-date="formState.endDate"
                    :title-errors="vuelidate.title.$errors"
                    :title-invalid="vuelidate.title.$error"
                    :min-end-date="minEndDate"
                    autofocus
                    select-title-on-focus
                    @submit="onSubmit"
                />

                <!-- Content selection -->
                <FormField :label="$t('LABEL_CLONE_CONTENT')">
                    <div
                        class="bg-surface-subtle/70 rounded-xl p-4 flex flex-col gap-4"
                    >
                        <!-- Base gears -->
                        <div class="flex items-center justify-between gap-2">
                            <div class="flex items-center gap-2">
                                <UCheckbox
                                    v-model="formState.includeBaseGears"
                                    id="clone-base-gears"
                                    :disabled="!hasAnyBaseGears"
                                />
                                <label
                                    for="clone-base-gears"
                                    :class="
                                        hasAnyBaseGears
                                            ? 'cursor-pointer'
                                            : 'text-color-light'
                                    "
                                >
                                    {{ $t('LABEL_BASE') }}
                                </label>
                            </div>
                            <span class="text-sm text-color-light">
                                {{
                                    $t(
                                        'INFO_GEAR_NUM',
                                        { num: displayBaseGearsCount },
                                        displayBaseGearsCount,
                                    )
                                }}
                            </span>
                        </div>

                        <!-- Worn gears -->
                        <div class="flex items-center justify-between gap-2">
                            <div class="flex items-center gap-2">
                                <UCheckbox
                                    v-model="formState.includeWornGears"
                                    id="clone-worn-gears"
                                    :disabled="!hasAnyWornGears"
                                />
                                <label
                                    for="clone-worn-gears"
                                    :class="
                                        hasAnyWornGears
                                            ? 'cursor-pointer'
                                            : 'text-color-light'
                                    "
                                >
                                    {{ $t('LABEL_WORN_GEARS') }}
                                </label>
                            </div>
                            <span class="text-sm text-color-light">
                                {{
                                    $t(
                                        'INFO_GEAR_NUM',
                                        { num: displayWornGearsCount },
                                        displayWornGearsCount,
                                    )
                                }}
                            </span>
                        </div>

                        <!-- Consumables -->
                        <div class="flex items-center justify-between gap-2">
                            <div class="flex items-center gap-2">
                                <UCheckbox
                                    v-model="formState.includeConsumables"
                                    id="clone-consumables"
                                    :disabled="summary.consumablesCount === 0"
                                />
                                <label
                                    for="clone-consumables"
                                    :class="
                                        summary.consumablesCount > 0
                                            ? 'cursor-pointer'
                                            : 'text-color-light'
                                    "
                                >
                                    {{ $t('LABEL_CONSUMABLES') }}
                                </label>
                            </div>
                            <span class="text-sm text-color-light">
                                {{
                                    $t(
                                        'INFO_ITEM_NUM',
                                        { num: summary.consumablesCount },
                                        summary.consumablesCount,
                                    )
                                }}
                            </span>
                        </div>

                        <!-- Description (only shown if source trip has one) -->
                        <div
                            v-if="summary.hasDescription"
                            class="flex items-center justify-between gap-2"
                        >
                            <div class="flex items-center gap-2">
                                <UCheckbox
                                    v-model="formState.includeDescription"
                                    id="clone-description"
                                />
                                <label
                                    for="clone-description"
                                    class="cursor-pointer"
                                >
                                    {{ $t('LABEL_DESCRIPTION') }}
                                </label>
                            </div>
                        </div>

                        <!-- Archived gears toggle (only shown if source trip has archived gears) -->
                        <template v-if="summary.archivedGearsCount > 0">
                            <HorizontalLine />
                            <div
                                class="flex items-center justify-between gap-2"
                            >
                                <div class="flex items-center gap-2">
                                    <UCheckbox
                                        v-model="formState.includeArchivedGears"
                                        id="clone-archived-gears"
                                        :disabled="!canIncludeArchivedGears"
                                    />
                                    <label
                                        for="clone-archived-gears"
                                        :class="[
                                            'text-sm',
                                            canIncludeArchivedGears
                                                ? 'cursor-pointer'
                                                : 'text-color-light',
                                        ]"
                                    >
                                        {{ $t('LABEL_INCLUDE_ARCHIVED_GEARS') }}
                                    </label>
                                </div>
                                <span class="text-sm text-color-light">
                                    {{
                                        $t(
                                            'INFO_GEAR_NUM',
                                            { num: relevantArchivedGearsCount },
                                            relevantArchivedGearsCount,
                                        )
                                    }}
                                </span>
                            </div>
                        </template>
                    </div>
                </FormField>

                <!-- Hint when one-trip gears exist and will be skipped -->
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
                    :label="$t('ACTION_CANCEL')"
                    variant="ghost"
                    color="neutral"
                    :disabled="isSaving"
                    @click="requestClose"
                />
                <UButton
                    color="secondary"
                    icon="i-material-symbols-light-content-copy-outline-rounded"
                    :label="$t('ACTION_CLONE')"
                    :loading="isSaving"
                    @click="onSubmit"
                />
            </div>
        </template>
    </UModal>
</template>

<script setup lang="ts">
import useVuelidate from '@vuelidate/core';

const { isCloningTrip, cloningTrip, onCompleteCloneTrip, onCancelCloneTrip } =
    useCloneTrip();
const { errorToast } = useErrorToast();
const { showStatus } = useStatusChip();
const i18n = useI18n();
const userTripsStore = useUserTripsStore();
const userGearsStore = useUserGearsStore();
const { gearMap } = storeToRefs(userGearsStore);

const emit = defineEmits<{
    'complete-clone': [tripId: string];
    cancel: [];
}>();

const isOpen = computed(() => isCloningTrip.value && !!cloningTrip.value);

const summary = computed(() =>
    cloningTrip.value
        ? tripClone.analyzeTripCloneSource(cloningTrip.value, gearMap.value)
        : {
              baseGearsCount: 0,
              archivedBaseGearsCount: 0,
              wornGearsCount: 0,
              archivedWornGearsCount: 0,
              archivedGearsCount: 0,
              oneTripGearsCount: 0,
              consumablesCount: 0,
              hasDescription: false,
          },
);

const hasAnyBaseGears = computed(
    () =>
        summary.value.baseGearsCount + summary.value.archivedBaseGearsCount > 0,
);
const hasAnyWornGears = computed(
    () =>
        summary.value.wornGearsCount + summary.value.archivedWornGearsCount > 0,
);

const formState = reactive<{
    title: string;
    dateMode: TripDateMode | undefined;
    startDate: Date | undefined;
    endDate: Date | undefined;
    includeBaseGears: boolean;
    includeWornGears: boolean;
    includeConsumables: boolean;
    includeDescription: boolean;
    includeArchivedGears: boolean;
}>({
    title: '',
    dateMode: undefined,
    startDate: undefined,
    endDate: undefined,
    includeBaseGears: true,
    includeWornGears: true,
    includeConsumables: true,
    includeDescription: false,
    includeArchivedGears: false,
});

const displayBaseGearsCount = computed(
    () =>
        summary.value.baseGearsCount +
        (formState.includeArchivedGears
            ? summary.value.archivedBaseGearsCount
            : 0),
);
const displayWornGearsCount = computed(
    () =>
        summary.value.wornGearsCount +
        (formState.includeArchivedGears
            ? summary.value.archivedWornGearsCount
            : 0),
);
const relevantArchivedGearsCount = computed(
    () =>
        (formState.includeBaseGears
            ? summary.value.archivedBaseGearsCount
            : 0) +
        (formState.includeWornGears ? summary.value.archivedWornGearsCount : 0),
);
const canIncludeArchivedGears = computed(
    () => relevantArchivedGearsCount.value > 0,
);

const formValidators = useFormValidators();
const formRules = {
    title: {
        required: formValidators.required,
        minLength: formValidators.minLength(constants.LIMIT.minNameLength),
        maxLength: formValidators.maxLength(constants.LIMIT.maxNameLength),
    },
};
const vuelidate = useVuelidate(formRules, formState, { $autoDirty: true });

const minEndDate = computed(() => {
    if (!formState.startDate) {
        return undefined;
    }
    const nextDay = new Date(formState.startDate);
    nextDay.setDate(nextDay.getDate() + 1);
    return nextDay;
});

watch(
    () => formState.startDate,
    (newStart) => {
        if (
            newStart &&
            formState.endDate &&
            formState.endDate.getTime() <= newStart.getTime()
        ) {
            formState.endDate = undefined;
        }
    },
);

watch(isOpen, (open) => {
    if (open && cloningTrip.value) {
        const sourceSummary = summary.value;
        formState.title = tripClone.buildClonedTripTitle(
            cloningTrip.value.title,
            i18n.t('INFO_CLONE_TRIP_TITLE_SUFFIX'),
            constants.LIMIT.maxNameLength,
        );
        formState.dateMode = cloningTrip.value.dateMode || undefined;
        formState.startDate = undefined;
        formState.endDate = undefined;
        formState.includeBaseGears =
            sourceSummary.baseGearsCount +
                sourceSummary.archivedBaseGearsCount >
            0;
        formState.includeWornGears =
            sourceSummary.wornGearsCount +
                sourceSummary.archivedWornGearsCount >
            0;
        formState.includeConsumables = sourceSummary.consumablesCount > 0;
        formState.includeDescription = false;
        formState.includeArchivedGears = false;
        vuelidate.value.$reset();
        openedState.value = JSON.stringify(formState);
    }
});

const onCancel = () => {
    emit('cancel');
    onCancelCloneTrip();
};

const isSaving = ref<boolean>(false);
const openedState = ref('');
const { confirmLeave } = useUnsavedGuard({
    isActive: () => isOpen.value,
    isDirty: () =>
        isOpen.value &&
        !isSaving.value &&
        JSON.stringify(formState) !== openedState.value,
});
const requestClose = () => {
    if (!isSaving.value) confirmLeave(onCancel);
};
const onSubmit = async () => {
    if (!cloningTrip.value) {
        return;
    }
    const valid = await vuelidate.value.$validate();
    if (!valid) {
        return;
    }

    const sourceTrip = cloningTrip.value;
    let startDate: string | undefined;
    let endDate: string | undefined;

    if (
        formState.dateMode === 'multi' &&
        formState.startDate &&
        formState.endDate &&
        formState.startDate.getTime() < formState.endDate.getTime()
    ) {
        startDate = dataUtils.formatDateToString(formState.startDate);
        endDate = dataUtils.formatDateToString(formState.endDate);
    } else if (formState.dateMode === 'single' && formState.startDate) {
        startDate = dataUtils.formatDateToString(formState.startDate);
        endDate = startDate;
    }

    const clonedTripData = tripClone.buildClonedTripData(
        sourceTrip,
        gearMap.value,
        {
            title: formState.title.trim(),
            dateMode: formState.dateMode || undefined,
            startDate,
            endDate,
            includeBaseGears: formState.includeBaseGears,
            includeWornGears: formState.includeWornGears,
            includeConsumables: formState.includeConsumables,
            includeDescription: formState.includeDescription,
            includeArchivedGears: formState.includeArchivedGears,
        },
    );

    try {
        isSaving.value = true;
        const newTripId = await userTripsStore.createTrip(clonedTripData);
        if (!newTripId) {
            throw new Error('Failed to clone trip');
        }
        analyticsUtils.log(constants.ANALYTICS_EVENTS.CLONE_TRIP, {
            date_mode: clonedTripData.dateMode,
        });
        showStatus(
            i18n.t('FEEDBACK_TRIP_CLONED', {
                tripName: clonedTripData.title,
            }),
        );
        onCompleteCloneTrip();
        emit('complete-clone', newTripId);
        await navigateTo(`/trip/${newTripId}`);
    } catch (error) {
        errorToast('Failed to clone trip', error);
    } finally {
        isSaving.value = false;
    }
};
</script>
