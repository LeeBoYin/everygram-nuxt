<!-- One field of the consumable form -->
<template>
    <FormField
        :label="$t(LABELS[field])"
        :errors="errors"
        :required="field === 'name'"
        :data-field="field"
    >
        <FieldStop
            v-if="previous && hasStops"
            :index="stopIndex"
            @focus="$emit('step', previous)"
        />
        <UInput
            v-if="field === 'name'"
            v-model="state.name"
            class="w-full"
            :maxlength="constants.LIMIT.maxNameLength"
            autocomplete="off"
            :enterkeyhint="hasSheet ? 'next' : undefined"
            :highlight="hasError"
            :color="color"
            @keypress.enter="$emit('enter')"
        />

        <UFieldGroup v-else-if="field === 'weight'" class="w-full">
            <UInputNumber
                v-model="state.weight"
                class="w-full"
                :ui="{ base: 'text-right' }"
                :increment="false"
                :decrement="false"
                :format-options="{
                    maximumFractionDigits: constants.LIMIT.maxFractionDigits,
                }"
                :min="constants.LIMIT.minWeight"
                :max="constants.LIMIT.maxWeight"
                :highlight="hasError"
                :color="color"
                @keypress.enter="$emit('enter')"
            />
            <WeightUnitAddon />
        </UFieldGroup>

        <UInputNumber
            v-else-if="field === 'quantity'"
            v-model="state.quantity"
            :min="constants.LIMIT.minQuantity"
            :max="constants.LIMIT.maxQuantity"
            class="w-full"
            :ui="{ base: 'text-center' }"
            :step="1"
            @keypress.enter="$emit('enter')"
        />

        <OptionSheetInput
            v-else-if="hasSheet"
            v-model="state.category"
            :options="categoryOptions"
            :placeholder="$t('ACTION_SELECT_A_CATEGORY')"
        >
            <template #icon="{ value }">
                <ConsumableCategoryAvatar :category="value" size="small" />
            </template>
            <template #option="{ value }">
                <CategoryLabel :category="value" />
            </template>
        </OptionSheetInput>
        <USelect
            v-else
            v-model="state.category"
            v-model:open="isListOpen"
            :items="categoryOptions"
            value-key="value"
            label-key="label"
            :placeholder="$t('ACTION_SELECT_A_CATEGORY')"
            :content="{ onCloseAutoFocus }"
            class="w-full"
            @focusin="onFocus"
        >
            <template #default="{ modelValue }">
                <CategoryLabel
                    v-if="modelValue"
                    :category="modelValue as ConsumableCategory"
                />
                <span v-else class="text-color-lighter">
                    {{ $t('ACTION_SELECT_A_CATEGORY') }}
                </span>
            </template>
            <template #item-label="{ item }">
                <CategoryLabel :category="item.value" />
            </template>
        </USelect>
        <FieldStop
            v-if="next && hasStops"
            :index="stopIndex + 1"
            @focus="$emit('step', next)"
        />
    </FormField>
</template>

<script setup lang="ts">
import type {
    ConsumableForm,
    ConsumableFormField,
} from '~/composables/use-consumable-form';

const LABELS: Record<ConsumableFormField, string> = {
    name: 'LABEL_NAME',
    weight: 'LABEL_WEIGHT',
    quantity: 'LABEL_QUANTITY',
    category: 'LABEL_CATEGORY',
};

const props = defineProps<{
    field: ConsumableFormField;
    form: ConsumableForm;
    /** All fields in the order of the previous / next buttons on a phone */
    order?: ConsumableFormField[];
    /** Reached with these buttons instead of tapping it */
    isStepped?: boolean;
}>();
const emit = defineEmits<{
    enter: [];
    /** Go to another field, asked for with the buttons above the keyboard */
    step: [field: ConsumableFormField];
}>();

const { isLargeScreen } = useDeviceMeta();
const { consumableCategoryToLabel } = useLangUtils();

const state = props.form.state;
const errors = computed(() => props.form.getErrors(props.field));
const hasError = computed(() => errors.value.length > 0);
const color = computed(() => (hasError.value ? 'error' : 'primary'));
const hasSheet = computed(() => !isLargeScreen.value);

const categoryOptions = computed(() =>
    constants.CONSUMABLE_CATEGORY_KEYS.map((category) => ({
        value: category,
        label: consumableCategoryToLabel(category),
    })),
);
const isListOpen = ref(false);
const { onFocus, onCloseAutoFocus } = useOpenOnTab(
    isListOpen,
    () => props.field === 'category',
);
const { previous, next, hasStops, stopIndex } = useStepsOfField(
    props,
    (field) => emit('step', field),
);
</script>
