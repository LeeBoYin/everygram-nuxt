<template>
    <PrimeDialog
        :visible="isOpen"
        :header="$t('ACTION_CLONE_TRIP')"
        modal
        class="w-full mx-2 max-w-30rem"
        @update:visible="
            (value: boolean) => {
                if (!value) {
                    onCancel();
                }
            }
        "
    >
        <template v-if="isOpen && cloningTrip" #default>
            <div class="flex flex-column">
                <!-- Source trip indicator -->
                <div
                    class="flex align-items-center gap-2 text-sm text-color-light mb-3"
                >
                    <i class="pi pi-copy text-xs flex-shrink-0" />
                    <span class="text-ellipsis">
                        {{
                            $t('INFO_CLONE_TRIP_FROM', {
                                tripName: cloningTrip.title,
                            })
                        }}
                    </span>
                </div>

                <!-- New trip title -->
                <FormField
                    :label="$t('LABEL_NAME')"
                    :errors="vuelidate.title.$errors"
                    required
                >
                    <PrimeInputText
                        ref="titleInputRef"
                        v-model="formState.title"
                        class="w-full"
                        :minlength="constants.LIMIT.minNameLength"
                        :maxlength="constants.LIMIT.maxNameLength"
                        autofocus
                        :invalid="vuelidate.title.$error"
                        @keypress.enter="onSubmit"
                    />
                </FormField>

                <!-- New trip dates (optional, blank by default) -->
                <FormField
                    :label="
                        formState.dateMode === 'multi'
                            ? $t('LABEL_TRIP_DATES')
                            : $t('LABEL_TRIP_DATE')
                    "
                >
                    <PrimeSelectButton
                        v-model="formState.dateMode"
                        :options="dateModeOptions"
                        optionLabel="label"
                        optionValue="value"
                        aria-labelledby="Date Mode"
                        class="mb-2 p-selectbutton--stretch"
                    />
                    <PrimeInputGroup v-if="formState.dateMode === 'multi'">
                        <PrimeCalendar
                            v-model="formState.startDate"
                            :dateFormat="constants.DATE_FORMAT"
                            :placeholder="constants.DATE_PLACEHOLDER"
                            class="w-7rem"
                        />
                        <PrimeInputGroupAddon class="min-w-0 p-1"
                            >~</PrimeInputGroupAddon
                        >
                        <PrimeCalendar
                            v-model="formState.endDate"
                            :minDate="minEndDate"
                            :dateFormat="constants.DATE_FORMAT"
                            :placeholder="constants.DATE_PLACEHOLDER"
                            class="w-7rem"
                        />
                    </PrimeInputGroup>
                    <PrimeCalendar
                        v-else-if="formState.dateMode === 'single'"
                        v-model="formState.startDate"
                        :dateFormat="constants.DATE_FORMAT"
                        :placeholder="constants.DATE_PLACEHOLDER"
                        class="w-full"
                    />
                </FormField>

                <!-- Content selection -->
                <FormField :label="$t('LABEL_CLONE_CONTENT')">
                    <div
                        class="surface-50 border-round-md p-3 flex flex-column gap-3"
                    >
                        <!-- Base gears -->
                        <div
                            class="flex align-items-center justify-content-between gap-2"
                        >
                            <div class="flex align-items-center gap-2">
                                <PrimeCheckbox
                                    v-model="formState.includeBaseGears"
                                    inputId="clone-base-gears"
                                    binary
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
                        <div
                            class="flex align-items-center justify-content-between gap-2"
                        >
                            <div class="flex align-items-center gap-2">
                                <PrimeCheckbox
                                    v-model="formState.includeWornGears"
                                    inputId="clone-worn-gears"
                                    binary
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
                        <div
                            class="flex align-items-center justify-content-between gap-2"
                        >
                            <div class="flex align-items-center gap-2">
                                <PrimeCheckbox
                                    v-model="formState.includeConsumables"
                                    inputId="clone-consumables"
                                    binary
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
                            class="flex align-items-center justify-content-between gap-2"
                        >
                            <div class="flex align-items-center gap-2">
                                <PrimeCheckbox
                                    v-model="formState.includeDescription"
                                    inputId="clone-description"
                                    binary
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
                                class="flex align-items-center justify-content-between gap-2"
                            >
                                <div class="flex align-items-center gap-2">
                                    <PrimeCheckbox
                                        v-model="formState.includeArchivedGears"
                                        inputId="clone-archived-gears"
                                        binary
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
            <PrimeButton
                :label="$t('ACTION_CANCEL')"
                text
                rounded
                severity="secondary"
                :disabled="isSaving"
                @click="onCancel"
            />
            <PrimeButton
                rounded
                :label="$t('ACTION_CLONE')"
                icon="pi pi-copy"
                :loading="isSaving"
                @click="onSubmit"
            />
        </template>
    </PrimeDialog>
</template>

<script setup lang="ts">
import useVuelidate from '@vuelidate/core';
import { useToast } from 'primevue/usetoast';

const { isCloningTrip, cloningTrip, onCompleteCloneTrip, onCancelCloneTrip } =
    useCloneTrip();
const { errorToast } = useErrorToast();
const toast = useToast();
const i18n = useI18n();
const userTripsStore = useUserTripsStore();
const { trips } = storeToRefs(userTripsStore);
const userGearsStore = useUserGearsStore();
const { gearMap } = storeToRefs(userGearsStore);

const emit = defineEmits<{
    'complete-clone': [tripId: string];
    cancel: [];
}>();

const isOpen = computed(() => isCloningTrip.value && !!cloningTrip.value);

const titleInputRef = ref<{ $el?: HTMLInputElement } | null>(null);

const dateModeOptions = computed<{ label: string; value: TripDateMode }[]>(
    () => [
        {
            label: i18n.t('LABEL_ONE_DAY'),
            value: constants.TRIP_DATE_MODE.single,
        },
        {
            label: i18n.t('LABEL_MULTI_DAY'),
            value: constants.TRIP_DATE_MODE.multi,
        },
    ],
);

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

watch(isOpen, async (open) => {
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

        await nextTick();
        titleInputRef.value?.$el?.select?.();
    }
});

const onCancel = () => {
    emit('cancel');
    onCancelCloneTrip();
};

const isSaving = ref<boolean>(false);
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
            trip_id: sourceTrip.id,
            date_mode: clonedTripData.dateMode,
            user_trip_num: trips.value.length,
        });
        toast.add({
            severity: 'secondary',
            summary: i18n.t('FEEDBACK_TRIP_CLONED', {
                tripName: clonedTripData.title,
            }),
            life: constants.TOAST_TTL,
        });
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
