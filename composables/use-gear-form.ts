import useVuelidate from '@vuelidate/core';

export type GearFormField =
    | 'name'
    | 'weight'
    | 'category'
    | 'brand'
    | 'photo'
    | 'description'
    | 'price'
    | 'acquiredDate'
    | 'purchasedFrom'
    | 'productUrl'
    | 'privateNote';

export const GEAR_FIELD_LABELS: Record<GearFormField, string> = {
    name: 'LABEL_NAME',
    weight: 'LABEL_WEIGHT',
    category: 'LABEL_CATEGORY',
    brand: 'LABEL_BRAND',
    photo: 'LABEL_PHOTO',
    description: 'LABEL_DESCRIPTION',
    price: 'LABEL_PRICE',
    acquiredDate: 'LABEL_ACQUIRED_DATE',
    purchasedFrom: 'LABEL_PURCHASED_FROM',
    productUrl: 'LABEL_PRODUCT_URL',
    privateNote: 'LABEL_PRIVATE_NOTE',
};

const getEmptyState = () => ({
    name: '',
    weight: undefined as number | undefined,
    category: undefined as GearCategory | undefined,
    brand: undefined as string | undefined,
    description: '',
    price: undefined as number | undefined,
    currency: constants.DEFAULT_CURRENCY_CODE as CurrencyCode,
    acquiredDate: undefined as Date | undefined,
    purchasedFrom: '',
    productUrl: '',
    privateNote: '',
    addToGears: true,
});

export type GearFormState = ReturnType<typeof getEmptyState>;

/** State, validation and photo of a gear being filled in. Doesn't save it. */
export default function useGearForm() {
    const { userMeta } = storeToRefs(useUserMetaStore());
    const state = reactive<GearFormState>(getEmptyState());
    const photoFile = shallowRef<Blob | null>(null);
    // changing it clears the file kept inside the photo field
    const photoFieldKey = ref(0);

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
        price: { minValue: validators.minValue(0) },
        description: {
            maxLength: validators.maxLength(LIMIT.maxGearDescriptionLength),
        },
        purchasedFrom: {
            maxLength: validators.maxLength(LIMIT.maxPurchasedFromLength),
        },
        productUrl: { productUrl: validators.productUrl },
        privateNote: {
            maxLength: validators.maxLength(LIMIT.maxGearDescriptionLength),
        },
    };
    const vuelidate = useVuelidate(rules, toRefs(state), {
        $scope: false,
    });

    const getErrors = (field: GearFormField) =>
        field in rules
            ? vuelidate.value[field as keyof typeof rules].$errors
            : [];

    const isFilled = (field: Exclude<GearFormField, 'photo'>) => {
        const value = state[field];
        return typeof value === 'string' ? !!value.trim() : value != null;
    };

    // Dirty: compared with how the form looked when it was last reset
    const savedState = ref('');
    const serialize = () => JSON.stringify(state);
    const isDirty = computed(
        () => !!photoFile.value || serialize() !== savedState.value,
    );

    const reset = (values: Partial<GearFormState> = {}) => {
        Object.assign(state, getEmptyState(), {
            currency: userMeta.value?.currency || state.currency,
            ...values,
        });
        photoFile.value = null;
        photoFieldKey.value++;
        savedState.value = serialize();
        vuelidate.value.$reset();
    };

    // after a page reload the saved currency arrives later than the form
    watch(
        () => userMeta.value?.currency,
        (currency) => {
            if (!currency || state.price !== undefined) return;
            const wasDirty = isDirty.value;
            state.currency = currency;
            if (!wasDirty) savedState.value = serialize();
        },
    );

    return {
        state,
        photoFile,
        photoFieldKey,
        isDirty,
        isFilled,
        reset,
        getErrors,
        validate: () => vuelidate.value.$validate(),
        toGearData: () => dataUtils.formatFormStateToEditingGear(state),
    };
}

export type GearForm = ReturnType<typeof useGearForm>;
