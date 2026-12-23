import useVuelidate from '@vuelidate/core';

export type ConsumableFormField = 'name' | 'weight' | 'quantity' | 'category';

export const CONSUMABLE_FORM_FIELDS: ConsumableFormField[] = [
    'name',
    'weight',
    'quantity',
    'category',
];

const getEmptyState = () => ({
    name: '',
    weight: undefined as number | undefined,
    quantity: undefined as number | undefined,
    category: undefined as ConsumableCategory | undefined,
});

/** State and validation of a consumable being filled in. Doesn't save it. */
export default function useConsumableForm() {
    const state = reactive(getEmptyState());
    const validators = useFormValidators();
    const { LIMIT } = constants;
    const rules = {
        name: {
            required: validators.required,
            minLength: validators.minLength(LIMIT.minNameLength),
            maxLength: validators.maxLength(LIMIT.maxNameLength),
        },
        weight: {
            minValue: validators.minValue(LIMIT.minWeight),
            maxValue: validators.maxValue(LIMIT.maxWeight),
        },
        quantity: {
            minValue: validators.minValue(LIMIT.minQuantity),
            maxValue: validators.maxValue(LIMIT.maxQuantity),
        },
    };
    const vuelidate = useVuelidate(rules, toRefs(state), { $scope: false });
    const getErrors = (field: ConsumableFormField) =>
        field === 'category' ? [] : vuelidate.value[field].$errors;

    // compared with how the form looked when it was last reset
    const savedState = ref('');
    const isDirty = computed(() => JSON.stringify(state) !== savedState.value);

    const reset = (values: Partial<Consumable> = {}) => {
        Object.assign(state, {
            name: values.name || '',
            weight: values.weight || undefined, // 0: not filled in
            quantity: values.quantity || undefined,
            category: values.category,
        });
        savedState.value = JSON.stringify(state);
        vuelidate.value.$reset();
    };

    return {
        state,
        isDirty,
        reset,
        getErrors,
        validate: () => vuelidate.value.$validate(),
        toConsumable: (id: string): Consumable => ({
            id,
            name: state.name,
            weight: state.weight || 0,
            category: state.category || 'others',
            ...(state.quantity && { quantity: state.quantity }),
        }),
    };
}

export type ConsumableForm = ReturnType<typeof useConsumableForm>;
