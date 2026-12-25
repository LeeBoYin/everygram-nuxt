import useVuelidate from '@vuelidate/core';
import { isEqual as _isEqual, pick as _pick } from 'lodash-es';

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
    | 'privateNote'
    | 'archiveReason'
    | 'archiveNote'
    | 'quantity';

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
    archiveReason: 'LABEL_ARCHIVE_REASON',
    archiveNote: 'LABEL_ARCHIVE_NOTE',
    quantity: 'LABEL_QUANTITY',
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
    // only when editing an archived gear
    isArchived: false,
    archiveReason: undefined as GearArchiveReason | undefined,
    archiveNote: '',
    addToGears: true,
    // only for a gear of a trip, and saved there
    quantity: undefined as number | undefined,
});

export type GearFormState = ReturnType<typeof getEmptyState>;

/** `quantity`: only when shown as part of a trip */
export type ShownGear = Gear & { quantity?: number };
export type GearChanges = EditingGear & { quantity?: number };

/** How the form looks when editing this gear */
export const gearToFormValues = (gear: ShownGear): Partial<GearFormState> => ({
    name: gear.name,
    weight: gear.weight || undefined, // 0: not filled in
    category: gear.category,
    brand: gear.brand?.key ?? gear.brand?.custom,
    description: gear.description ?? '',
    price: gear.price,
    ...(gear.currency && { currency: gear.currency }),
    // without the time it would be read as UTC: another day in some time zones
    acquiredDate: gear.acquiredDate
        ? new Date(`${gear.acquiredDate}T00:00:00`)
        : undefined,
    purchasedFrom: gear.purchasedFrom ?? '',
    productUrl: gear.productUrl ?? '',
    privateNote: gear.privateNote ?? '',
    isArchived: !!gear.isArchived,
    archiveReason: gear.archiveReason,
    archiveNote: gear.archiveNote ?? '',
    quantity: gear.quantity,
});

/** State, validation and photo of a gear being filled in. Doesn't save it. */
export default function useGearForm() {
    const { userMeta } = storeToRefs(useUserMetaStore());
    const state = reactive<GearFormState>(getEmptyState());
    const photoFile = shallowRef<Blob | null>(null);
    // a chosen photo is compressed first, which can take a while on a phone
    const isPreparingPhoto = ref(false);
    const waitForPhoto = () =>
        new Promise<void>((resolve) => {
            if (!isPreparingPhoto.value) return resolve();
            const stop = watch(isPreparingPhoto, () => {
                stop();
                resolve();
            });
        });
    // the photo the gear already has
    const isPhotoRemoved = ref(false);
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
        quantity: {
            minValue: validators.minValue(LIMIT.minQuantity),
            maxValue: validators.maxValue(LIMIT.maxQuantity),
        },
        archiveNote: {
            maxLength: validators.maxLength(LIMIT.maxGearArchiveNoteLength),
        },
    };
    const vuelidate = useVuelidate(rules, toRefs(state), {
        $scope: false,
    });

    const getErrors = (field: GearFormField) =>
        field in rules
            ? vuelidate.value[field as keyof typeof rules].$errors
            : [];

    // One field on its own, with what belongs to it
    const getFieldState = (field: Exclude<GearFormField, 'photo'>) =>
        _pick(state, field === 'price' ? ['price', 'currency'] : [field]);
    const resetField = (
        field: Exclude<GearFormField, 'photo'>,
        gear: ShownGear,
    ) => {
        const values: GearFormState = {
            ...getEmptyState(),
            currency: userMeta.value?.currency || state.currency,
            ...gearToFormValues(gear),
        };
        state.isArchived = values.isArchived;
        Object.assign(
            state,
            _pick(values, field === 'price' ? ['price', 'currency'] : [field]),
        );
        if (field in rules) {
            vuelidate.value[field as keyof typeof rules].$reset();
        }
    };
    const validateField = (field: Exclude<GearFormField, 'photo'>) => {
        if (!(field in rules)) return true;
        const validation = vuelidate.value[field as keyof typeof rules];
        validation.$touch();
        return !validation.$invalid;
    };

    const isFilled = (field: Exclude<GearFormField, 'photo'>) => {
        const value = state[field];
        return typeof value === 'string' ? !!value.trim() : value != null;
    };

    // Dirty: compared with how the form looked when it was last reset
    const savedState = ref('');
    let savedData: GearChanges = {};
    const serialize = () => JSON.stringify(state);
    const isDirty = computed(
        () =>
            !!photoFile.value ||
            isPreparingPhoto.value ||
            isPhotoRemoved.value ||
            serialize() !== savedState.value,
    );

    const getQuantity = () => state.quantity || constants.LIMIT.minQuantity;
    const toGearData = (): EditingGear => ({
        ...dataUtils.formatFormStateToEditingGear(state),
        ...(state.isArchived && {
            archiveReason: state.archiveReason,
            archiveNote: state.archiveNote.trim() || undefined,
        }),
    });
    const getData = (): GearChanges => ({
        ...toGearData(),
        quantity: getQuantity(),
    });
    /**
     * Only what is different since the last reset, so that it doesn't replace
     * what was changed on another device
     */
    const getChanges = (): GearChanges => {
        const data = getData();
        const isChanged = (key: keyof GearChanges) =>
            !_isEqual(data[key], savedData[key]);
        const keys = (Object.keys(data) as (keyof GearChanges)[]).filter(
            // a price is nothing without its currency
            (key) =>
                key === 'price' || key === 'currency'
                    ? isChanged('price') || isChanged('currency')
                    : isChanged(key),
        );
        return _pick(data, keys) as GearChanges;
    };

    const reset = (values: Partial<GearFormState> = {}) => {
        Object.assign(state, getEmptyState(), {
            currency: userMeta.value?.currency || state.currency,
            ...values,
        });
        photoFile.value = null;
        isPreparingPhoto.value = false;
        isPhotoRemoved.value = false;
        photoFieldKey.value++;
        savedState.value = serialize();
        savedData = getData();
        vuelidate.value.$reset();
    };

    // after a page reload the saved currency arrives later than the form
    watch(
        () => userMeta.value?.currency,
        (currency) => {
            if (!currency || state.price !== undefined) return;
            const wasDirty = isDirty.value;
            state.currency = currency;
            if (!wasDirty) {
                savedState.value = serialize();
                savedData = getData();
            }
        },
    );

    return {
        state,
        photoFile,
        isPreparingPhoto,
        waitForPhoto,
        isPhotoRemoved,
        photoFieldKey,
        isDirty,
        isFilled,
        reset,
        getErrors,
        getFieldState,
        resetField,
        validateField,
        validate: () => vuelidate.value.$validate(),
        /** An emptied one means a single one */
        getQuantity,
        toGearData,
        getChanges,
    };
}

export type GearForm = ReturnType<typeof useGearForm>;
