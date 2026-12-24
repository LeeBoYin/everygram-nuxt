<!-- Creates gears: open it with `openCreate` of `useGearPanel` -->
<template>
    <TaskPanel
        v-slot="{ save: saveAndClose }"
        :open="isOpen"
        :title="$t(isWorn ? 'ACTION_CREATE_WORN_GEAR' : 'ACTION_CREATE_GEAR')"
        :is-dirty="form.isDirty.value || hasUnfinished"
        :submit="submit"
        :validate="validate"
        @focus-first="focusName"
        @discard="discard"
        @close="closeCreate"
    >
        <div ref="formRef" @focusin="steppedField = undefined">
            <template v-for="field in MAIN_FIELDS" :key="field">
                <GearFormField
                    :field="field"
                    :form="form"
                    :categories="categories"
                    :order="stepOrder"
                    :is-stepped="steppedField === field"
                    @step="stepTo"
                    @enter="onEnter(field, saveAndClose)"
                />
                <!-- up here: it is easy to save without scrolling down -->
                <UCheckbox
                    v-if="tripId && field === 'name'"
                    v-model="form.state.addToGears"
                    :label="$t('LABEL_ADD_TO_GEARS')"
                    class="-mt-1 mb-4 py-1"
                />
            </template>
            <section
                class="rounded-xl bg-eg-brown-200/45 dark:bg-surface-subtle"
            >
                <button
                    type="button"
                    class="flex items-start justify-between gap-3 w-full px-4 py-3 rounded-xl text-left"
                    :aria-expanded="isMoreOpen"
                    @click="isMoreOpen = !isMoreOpen"
                    @focus="onMoreFocus"
                >
                    <span class="min-w-0">
                        <span class="block text-base font-medium text-color">
                            {{ $t('LABEL_MORE_DETAILS') }}
                        </span>
                        <span
                            v-if="!isMoreOpen"
                            class="flex flex-wrap gap-x-3 gap-y-0.5 mt-0.5 text-sm"
                        >
                            <span
                                v-for="field in MORE_FIELDS"
                                :key="field"
                                :data-filled="form.isFilled(field)"
                                :class="[
                                    'inline-flex items-center gap-0.5',
                                    form.isFilled(field)
                                        ? 'text-color font-medium'
                                        : 'text-color-lighter',
                                ]"
                            >
                                {{ $t(GEAR_FIELD_LABELS[field]) }}
                                <UIcon
                                    v-if="form.isFilled(field)"
                                    name="i-material-symbols-light-check-rounded"
                                    class="size-4.5 shrink-0 text-color-light"
                                />
                            </span>
                        </span>
                    </span>
                    <UIcon
                        name="i-material-symbols-light-keyboard-arrow-down-rounded"
                        :class="[
                            'size-6 shrink-0 text-color-light transition-transform',
                            { 'rotate-180': isMoreOpen },
                        ]"
                    />
                </button>
                <div v-if="isMoreOpen" class="px-4 pt-1 pb-1">
                    <GearFormField
                        v-for="field in MORE_FIELDS"
                        :key="field"
                        :field="field"
                        :form="form"
                        :order="stepOrder"
                        :is-stepped="steppedField === field"
                        @step="stepTo"
                        @enter="onEnter(field, saveAndClose)"
                    />
                </div>
            </section>
        </div>
    </TaskPanel>
</template>

<script setup lang="ts">
import {
    GEAR_FIELD_LABELS,
    type GearFormField,
} from '~/composables/use-gear-form';

const props = defineProps<{
    /** Also adds the created gears to this trip */
    tripId?: string;
}>();

const MAIN_FIELDS: GearFormField[] = [
    'name',
    'weight',
    'category',
    'brand',
    'photo',
    'description',
];
const MORE_FIELDS: Exclude<GearFormField, 'photo'>[] = [
    'price',
    'acquiredDate',
    'purchasedFrom',
    'productUrl',
    'privateNote',
];

const { isLargeScreen } = useDeviceMeta();
const { isCreating: isOpen, createOptions, closeCreate } = useGearPanel();
const form = useGearForm();
const { hasUnfinished, save, discard } = useCreateGear();

const formRef = ref<HTMLElement | null>(null);
// kept while the panel closes, when the options are already gone
const section = ref<TripGearType>('gears');
const isWorn = computed(() => !!props.tripId && section.value === 'wornGears');
const isMoreOpen = ref(false);

const categories = computed(() =>
    isWorn.value ? constants.WEARABLE_GEAR_CATEGORY_KEYS : undefined,
);

const { stepOrder, steppedField, focusField, stepTo } =
    useFormSteps<GearFormField>(formRef, () => [
        ...MAIN_FIELDS,
        ...(isMoreOpen.value ? MORE_FIELDS : []),
    ]);
const focusName = () => focusField('name');
// opens when Tab gets there from the fields above, to go on to the last field
const onMoreFocus = (event: FocusEvent) => {
    const isFromFields = formRef.value?.contains(event.relatedTarget as Node);
    const button = event.target as HTMLElement;
    if (isLargeScreen.value && isFromFields && button.matches(':focus-visible'))
        isMoreOpen.value = true;
};

// start over whenever the panel opens
watch(
    createOptions,
    (options) => {
        if (!options) return;
        const { category } = options;
        section.value = options.section ?? 'gears';
        const isAllowed =
            !category ||
            !categories.value ||
            categories.value.includes(category);
        form.reset({ category: isAllowed ? category : undefined });
        isMoreOpen.value = false;
        focusName();
    },
    { immediate: true },
);

const onEnter = (field: GearFormField, saveAndClose: () => void) => {
    if (isLargeScreen.value) {
        saveAndClose();
    } else if (field === 'name') {
        // on a phone it's easy to hit return by mistake: never save with it
        focusField('weight');
    }
};

const validate = async () => {
    if (await form.validate()) return true;
    if (form.getErrors('name').length) {
        focusName();
    } else if (MORE_FIELDS.some((field) => form.getErrors(field).length)) {
        isMoreOpen.value = true;
    }
    return false;
};
const submit = async () => {
    if (!(await validate())) return undefined;
    await form.waitForPhoto();
    const gearData = form.toGearData();
    const trip = props.tripId
        ? { tripId: props.tripId, section: section.value }
        : undefined;
    if (trip) {
        gearData.isForOneTrip = form.state.addToGears ? undefined : true;
    }
    await save({ gearData, photoFile: form.photoFile.value, trip });
    form.reset({
        category: form.state.category,
        addToGears: form.state.addToGears,
    });
    return gearData.name ?? '';
};
</script>
