<template>
    <UModal
        v-if="isLargeScreen"
        :open="isOpen"
        :title="editingTrip ? $t('ACTION_EDIT_TRIP') : $t('ACTION_CREATE_TRIP')"
        :ui="{ content: 'sm:max-w-[50rem]' }"
        :dismissible="!isSaving"
        @update:open="(value: boolean) => !value && requestClose()"
    >
        <template v-if="isOpen" #body>
            <TripInfoFields
                :form="formState"
                :vuelidate="vuelidate"
                :autofocus="!editingTrip"
                @submit="onSubmit"
            />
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
                    :label="
                        editingTrip ? $t('ACTION_SAVE') : $t('ACTION_CREATE')
                    "
                    :loading="isSaving"
                    @click="onSubmit()"
                />
            </div>
        </template>
    </UModal>
    <TaskPanel
        v-else
        :open="isOpen"
        :title="$t(isEditing ? 'ACTION_EDIT_TRIP' : 'ACTION_CREATE_TRIP')"
        :is-editing="isEditing"
        :is-creating-one="!isEditing"
        :is-dirty="isDirty"
        :submit="submit"
        :validate="() => vuelidate.$validate()"
        @focus-first="onFocusFirst"
        @close="onCancelEditTrip"
    >
        <div ref="fieldsRef">
            <TripInfoFields :form="formState" :vuelidate="vuelidate" />
        </div>
    </TaskPanel>
</template>

<script setup lang="ts">
import useVuelidate from '@vuelidate/core';
import { deleteField } from '~/utils/firestore/lazy';
import { pick as _pick } from 'lodash-es';

const {
    onCompleteCreateTrip,
    onCompleteEditTrip,
    onCancelEditTrip,
    isAddingTrip,
    isEditingTrip,
    editingTrip,
    isOpeningNewTrip,
} = useEditTrip();
const { errorToast } = useErrorToast();
const { isLargeScreen } = useDeviceMeta();

const isOpen = computed(() => isAddingTrip.value || isEditingTrip.value);

const emit = defineEmits<{
    'complete-create': [trip: Trip];
    'complete-edit': [trip: Trip];
    cancel: [];
}>();

const userTripsStore = useUserTripsStore();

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
        isEditing.value = !!editingTrip.value;
        savedState.value = getState();
    }
});

// kept while the sheet closes
const isEditing = ref(false);
const getState = () => JSON.stringify(formState);
const savedState = ref('');
const isDirty = computed(() => getState() !== savedState.value);

const fieldsRef = ref<HTMLElement | null>(null);
// on a phone the keyboard would cover what is there to be edited
const onFocusFirst = () => {
    if (!isEditing.value) fieldsRef.value?.querySelector('input')?.focus();
};

/** The rest may have been changed on another device meanwhile */
const getChangedTripData = (trip: Trip, tripData: EditingTrip) => {
    // only valid together
    const dates = ['dateMode', 'startDate', 'endDate'] as const;
    const isChanged = (key: 'title' | 'description' | (typeof dates)[number]) =>
        key in tripData && (tripData[key] ?? '') !== (trip[key] ?? '');
    return _pick(tripData, [
        ...(['title', 'description'] as const).filter(isChanged),
        ...(dates.some(isChanged) ? dates : []),
    ]);
};

const isSaving = ref<boolean>(false);
/** Returns the name of the trip, or nothing when a field is invalid */
const submit = async () => {
    if (!(await vuelidate.value.$validate())) return undefined;

    // both dates were cleared
    const isDateRemoved =
        !!editingTrip.value?.startDate &&
        !formState.startDate &&
        !(formState.dateMode === 'multi' && formState.endDate);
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
        ...(isDateRemoved && {
            startDate: deleteField() as unknown as undefined,
            endDate: deleteField() as unknown as undefined,
        }),
    };

    if (editingTrip.value) {
        await userTripsStore.updateTrip({
            id: editingTrip.value.id,
            tripData: getChangedTripData(editingTrip.value, tripData),
        });
        const updatedTrip = userTripsStore.getTripById(editingTrip.value.id);
        if (updatedTrip) {
            emit('complete-edit', updatedTrip);
        }
    } else {
        const tripId = await userTripsStore.createTrip(tripData);
        if (!tripId) {
            throw new Error('Failed to create trip');
        }
        const createdTrip = userTripsStore.getTripById(tripId);
        if (createdTrip) {
            emit('complete-create', createdTrip);
        }
        if (isOpeningNewTrip.value) await navigateTo(`/trip/${tripId}`);
        analyticsUtils.log(constants.ANALYTICS_EVENTS.CREATE_TRIP, {
            date_mode: tripData.dateMode,
        });
    }
    savedState.value = getState();
    return tripData.title;
};
// the sheet of a phone asks by itself, see `TaskPanel`
const isDialogOpen = () => isLargeScreen.value && isOpen.value;
const { confirmLeave } = useUnsavedGuard({
    isActive: isDialogOpen,
    // not while saving: opening the new trip must not ask
    isDirty: () => isDialogOpen() && !isSaving.value && isDirty.value,
});
const requestClose = () => {
    if (isSaving.value) return;
    confirmLeave(() => {
        emit('cancel');
        onCancelEditTrip();
    });
};

const onSubmit = async () => {
    const isCreating = isAddingTrip.value;
    try {
        isSaving.value = true;
        if ((await submit()) === undefined) return;
        if (isCreating) onCompleteCreateTrip();
        else onCompleteEditTrip();
    } catch (error) {
        errorToast('Failed to save trip', error);
    } finally {
        isSaving.value = false;
    }
};
</script>
