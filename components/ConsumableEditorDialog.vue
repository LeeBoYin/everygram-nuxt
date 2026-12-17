<template>
    <UModal
        :open="isOpen"
        :title="
            editingConsumable
                ? $t('ACTION_EDIT_CONSUMABLE')
                : $t('ACTION_CREATE_CONSUMABLE')
        "
        :ui="{ content: 'sm:max-w-80 mx-2' }"
        @update:open="
            (value: boolean) => {
                if (!value) {
                    $emit('cancel');
                    onCancelEditConsumable();
                }
            }
        "
    >
        <template v-if="isOpen" #body>
            <!-- name -->
            <FormField
                :label="$t('LABEL_NAME')"
                :errors="vuelidate.name.$errors"
                required
            >
                <UInput
                    v-model="formState.name"
                    class="w-full"
                    :minlength="constants.LIMIT.minNameLength"
                    :maxlength="constants.LIMIT.maxNameLength"
                    :autofocus="!editingConsumable"
                    :highlight="vuelidate.name.$error"
                    :color="vuelidate.name.$error ? 'error' : 'primary'"
                    @keypress.enter="onSubmit"
                />
            </FormField>
            <!-- weight -->
            <FormField
                :label="$t('LABEL_WEIGHT')"
                :errors="vuelidate.weight.$errors"
            >
                <UFieldGroup class="w-full">
                    <UInputNumber
                        v-model="formState.weight"
                        class="w-full"
                        :ui="{ base: 'text-right' }"
                        :increment="false"
                        :decrement="false"
                        :format-options="{
                            maximumFractionDigits:
                                constants.LIMIT.maxFractionDigits,
                        }"
                        :min="constants.LIMIT.minWeight"
                        :max="constants.LIMIT.maxWeight"
                        :highlight="vuelidate.weight.$error"
                        :color="vuelidate.weight.$error ? 'error' : 'primary'"
                        @keypress.enter="onSubmit"
                    />
                    <WeightUnitAddon />
                </UFieldGroup>
            </FormField>
            <!-- quantity -->
            <FormField :label="$t('LABEL_QUANTITY')">
                <UInputNumber
                    v-model="formState.quantity"
                    :min="constants.LIMIT.minQuantity"
                    :max="constants.LIMIT.maxQuantity"
                    class="w-full"
                    :ui="{ base: 'text-right' }"
                    :step="1"
                    @keypress.enter="onSubmit"
                />
            </FormField>
            <!-- category -->
            <FormField :label="$t('LABEL_CATEGORY')">
                <USelect
                    v-model="formState.category"
                    :items="categoryOptions"
                    value-key="value"
                    label-key="label"
                    :placeholder="$t('ACTION_SELECT_A_CATEGORY')"
                    class="w-full"
                >
                    <template #default="{ modelValue }">
                        <CategoryLabel
                            v-if="modelValue"
                            :category="modelValue"
                        />
                        <span v-else class="text-color-lighter">
                            {{ $t('ACTION_SELECT_A_CATEGORY') }}
                        </span>
                    </template>
                    <template #item="{ item }">
                        <CategoryLabel :category="item.value" />
                    </template>
                </USelect>
            </FormField>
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
                            onCancelEditConsumable();
                        }
                    "
                />
                <UButton
                    class="rounded-full"
                    :label="
                        editingConsumable
                            ? $t('ACTION_SAVE')
                            : $t('ACTION_CREATE')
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

const props = defineProps<{
    tripId: string;
}>();

const emit = defineEmits<{
    'complete-create': [consumable: Consumable];
    'complete-edit': [consumable: Consumable];
    cancel: [];
}>();

const {
    isAddingConsumable,
    isEditingConsumable,
    editingConsumable,
    defaultConsumableCategory,
    onCompleteCreateConsumable,
    onCompleteEditConsumable,
    onCancelEditConsumable,
} = useEditConsumable();
const { errorToast } = useErrorToast();

const isOpen = computed(
    () => isAddingConsumable.value || isEditingConsumable.value,
);

const { consumableCategoryToLabel } = useLangUtils();
const categoryOptions = computed(() =>
    constants.CONSUMABLE_CATEGORY_KEYS.map((category) => ({
        value: category,
        label: consumableCategoryToLabel(category),
    })),
);
const userTripsStore = useUserTripsStore();
const trip = computed(() => userTripsStore.getTripById(props.tripId));

// form state and validation rules
const initialFormState = {
    name: '',
    weight: undefined,
    category: undefined,
    quantity: undefined,
};
const formState = reactive<{
    name: string;
    weight: number | undefined;
    category: ConsumableCategory | undefined;
    quantity: number | undefined;
}>({ ...initialFormState });
const formValidators = useFormValidators();
const formRules = {
    name: {
        required: formValidators.required,
        minLength: formValidators.minLength(constants.LIMIT.minNameLength),
        maxLength: formValidators.maxLength(constants.LIMIT.maxNameLength),
    },
    weight: {
        minValue: formValidators.minValue(constants.LIMIT.minWeight),
        maxValue: formValidators.maxValue(constants.LIMIT.maxWeight),
    },
    quantity: {
        minValue: formValidators.minValue(constants.LIMIT.minQuantity),
        maxValue: formValidators.maxValue(constants.LIMIT.maxQuantity),
    },
};
const vuelidate = useVuelidate(formRules, formState, { $autoDirty: true });

watch(isOpen, (newValue) => {
    if (newValue) {
        formState.name = editingConsumable.value?.name || initialFormState.name;
        formState.weight =
            editingConsumable.value?.weight || initialFormState.weight;
        formState.category =
            editingConsumable.value?.category ||
            defaultConsumableCategory.value ||
            initialFormState.category;
        formState.quantity =
            editingConsumable.value?.quantity || initialFormState.quantity;
        vuelidate.value.$reset();
    }
});

const isSaving = ref<boolean>(false);
const onSubmit = async () => {
    const valid = await vuelidate.value.$validate();
    if (!valid) {
        return;
    }

    const consumableData: Consumable = {
        id: editingConsumable.value?.id || crypto.randomUUID(),
        name: formState.name,
        weight: formState.weight || 0,
        category: formState.category || 'others',
    };

    if (formState.quantity !== undefined && formState.quantity > 0) {
        consumableData.quantity = formState.quantity;
    }

    try {
        isSaving.value = true;
        if (editingConsumable.value) {
            await userTripsStore.updateConsumableInTrip({
                tripId: props.tripId,
                consumableId: editingConsumable.value.id,
                consumable: consumableData,
            });
            emit('complete-edit', consumableData);
            onCompleteEditConsumable();
        } else {
            await userTripsStore.addConsumableToTrip({
                tripId: props.tripId,
                consumable: consumableData,
            });
            emit('complete-create', consumableData);
            onCompleteCreateConsumable();
            analyticsUtils.log(constants.ANALYTICS_EVENTS.CREATE_CONSUMABLE, {
                consumable_category: consumableData.category,
            });
        }
    } catch (error) {
        errorToast('Failed to save consumable', error);
    } finally {
        isSaving.value = false;
    }
};
</script>
