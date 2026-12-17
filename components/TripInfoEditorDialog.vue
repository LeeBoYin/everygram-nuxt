<template>
    <UModal
        :open="isOpen"
        :title="editingTrip ? $t('ACTION_EDIT_TRIP') : $t('ACTION_CREATE_TRIP')"
        :ui="{ content: 'sm:max-w-[50rem] mx-2' }"
        @update:open="
            (value: boolean) => {
                if (!value) {
                    $emit('cancel');
                    onCancelEditTrip();
                }
            }
        "
    >
        <template v-if="isOpen" #body>
            <div class="grid grid-cols-12 gap-4">
                <!-- primary data: left column -->
                <div class="col-span-12 lg:col-span-5">
                    <FormField
                        :label="$t('LABEL_NAME')"
                        :errors="vuelidate.title.$errors"
                        required
                    >
                        <UInput
                            v-model="formState.title"
                            class="w-full"
                            :minlength="constants.LIMIT.minNameLength"
                            :maxlength="constants.LIMIT.maxNameLength"
                            :autofocus="!editingTrip"
                            :highlight="vuelidate.title.$error"
                            :color="
                                vuelidate.title.$error ? 'error' : 'primary'
                            "
                            @keypress.enter="onSubmit"
                        />
                    </FormField>
                    <FormField
                        :label="
                            formState.dateMode === 'multi'
                                ? $t('LABEL_TRIP_DATES')
                                : $t('LABEL_TRIP_DATE')
                        "
                    >
                        <SegmentedSelect
                            v-model="formState.dateMode"
                            :options="dateModeOptions"
                            stretch
                            class="mb-2 w-full"
                        />
                        <div
                            v-if="formState.dateMode === 'multi'"
                            class="flex items-center gap-2"
                        >
                            <DatePickerInput
                                v-model="formState.startDate"
                                :placeholder="constants.DATE_PLACEHOLDER"
                                class="flex-1 min-w-0"
                            />
                            <span class="text-color-light shrink-0">~</span>
                            <DatePickerInput
                                v-model="formState.endDate"
                                :placeholder="constants.DATE_PLACEHOLDER"
                                class="flex-1 min-w-0"
                            />
                        </div>
                        <DatePickerInput
                            v-else-if="formState.dateMode === 'single'"
                            v-model="formState.startDate"
                            :placeholder="constants.DATE_PLACEHOLDER"
                            class="w-full"
                        />
                    </FormField>
                </div>
                <!-- secondary data: right column -->
                <div class="col-span-12 lg:col-span-7">
                    <!-- textarea form field for trip description -->
                    <FormField :label="$t('LABEL_DESCRIPTION')">
                        <UTextarea
                            v-model="formState.description"
                            class="w-full"
                            :rows="6"
                            autoresize
                            :highlight="vuelidate.description.$error"
                            :color="
                                vuelidate.description.$error
                                    ? 'error'
                                    : 'primary'
                            "
                            :maxlength="
                                constants.LIMIT.maxTripDescriptionLength
                            "
                        />
                        <HintInfo
                            :description="$t('INFO_MARKDOWN_SUPPORTED')"
                            size="xs"
                            class="mt-1"
                        />
                    </FormField>
                </div>
            </div>
        </template>
        <template #footer>
            <div class="flex justify-end gap-2 w-full">
                <UButton
                    :label="$t('ACTION_CANCEL')"
                    variant="ghost"
                    color="neutral"
                    class="rounded-full"
                    :disabled="isSaving"
                    @click="
                        () => {
                            $emit('cancel');
                            onCancelEditTrip();
                        }
                    "
                />
                <UButton
                    class="rounded-full"
                    :label="
                        editingTrip ? $t('ACTION_SAVE') : $t('ACTION_CREATE')
                    "
                    :loading="isSaving"
                    @click="onSubmit()"
                />
            </div>
        </template>
    </UModal>
</template>

<script setup lang="ts">
import useVuelidate from '@vuelidate/core';

const {
    onCompleteCreateTrip,
    onCompleteEditTrip,
    onCancelEditTrip,
    isAddingTrip,
    isEditingTrip,
    editingTrip,
} = useEditTrip();
const { errorToast } = useErrorToast();

const isOpen = computed(() => isAddingTrip.value || isEditingTrip.value);

const emit = defineEmits<{
    'complete-create': [trip: Trip];
    'complete-edit': [trip: Trip];
    cancel: [];
}>();

const userTripsStore = useUserTripsStore();
const { trips } = storeToRefs(userTripsStore);
const i18n = useI18n();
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

// form state and validation rules
const initialFormState = {
    title: '',
    description: '',
    dateMode: undefined,
    startDate: undefined,
    endDate: undefined,
};
const formState = reactive<{
    title: string;
    description: string;
    dateMode: TripDateMode | undefined;
    startDate: Date | undefined;
    endDate: Date | undefined;
}>({ ...initialFormState });
const formValidators = useFormValidators();
const formRules = {
    title: {
        required: formValidators.required,
        minLength: formValidators.minLength(constants.LIMIT.minNameLength),
        maxLength: formValidators.maxLength(constants.LIMIT.maxNameLength),
    },
    description: {
        maxLength: formValidators.maxLength(
            constants.LIMIT.maxTripDescriptionLength,
        ),
    },
};
const vuelidate = useVuelidate(formRules, formState, { $autoDirty: true });

watch(isOpen, (newValue) => {
    if (newValue) {
        formState.title = editingTrip.value?.title || initialFormState.title;
        formState.description =
            editingTrip.value?.description || initialFormState.description;
        formState.dateMode =
            editingTrip.value?.dateMode || initialFormState.dateMode;
        formState.startDate =
            (editingTrip.value?.startDate &&
                new Date(editingTrip.value?.startDate)) ||
            initialFormState.startDate;
        formState.endDate =
            (editingTrip.value?.endDate &&
                new Date(editingTrip.value?.endDate)) ||
            initialFormState.endDate;
        vuelidate.value.$reset();
    }
});

const isSaving = ref<boolean>(false);
const onSubmit = async () => {
    const valid = await vuelidate.value.$validate();
    if (!valid) {
        return;
    }

    const tripData = {
        title: formState.title,
        description: formState.description,
        ...(formState.dateMode && { dateMode: formState.dateMode }),
        ...(formState.dateMode === 'multi' &&
            formState.startDate &&
            formState.endDate &&
            formState.startDate.getTime() < formState.endDate.getTime() && {
                startDate: dataUtils.formatDateToString(formState.startDate),
                endDate: dataUtils.formatDateToString(formState.endDate),
            }),
        ...(formState.dateMode === 'single' &&
            formState.startDate && {
                startDate: dataUtils.formatDateToString(formState.startDate),
                endDate: dataUtils.formatDateToString(formState.startDate),
            }),
    };

    try {
        isSaving.value = true;
        if (editingTrip.value) {
            await userTripsStore.updateTrip({
                id: editingTrip.value.id,
                tripData,
            });
            const updatedTrip = userTripsStore.getTripById(
                editingTrip.value.id,
            );
            if (updatedTrip) {
                emit('complete-edit', updatedTrip);
            }
            onCompleteEditTrip();
        } else {
            const tripId = await userTripsStore.createTrip(tripData);
            if (!tripId) {
                throw new Error('Failed to create trip');
            }
            const createdTrip = userTripsStore.getTripById(tripId);
            if (createdTrip) {
                emit('complete-create', createdTrip);
            }
            onCompleteCreateTrip();
            analyticsUtils.log(constants.ANALYTICS_EVENTS.CREATE_TRIP, {
                date_mode: tripData.dateMode,
                user_trip_num: trips.value.length,
            });
        }
    } catch (error) {
        errorToast('Failed to save trip', error);
    } finally {
        isSaving.value = false;
    }
};
</script>
