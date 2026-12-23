<!-- Creates gears in the panel, opened with `useGearPanel` on the same page -->
<template>
    <FormPanel
        :open="isOpen"
        :title="$t(isWorn ? 'ACTION_CREATE_WORN_GEAR' : 'ACTION_CREATE_GEAR')"
        @ready="focusName"
        @close="requestClose"
    >
        <template #status>
            <FormStatus v-if="hasSaveError" type="error">
                {{ $t('ERROR_SAVE_GEAR') }}
            </FormStatus>
            <!-- key: animates again for every saved gear -->
            <FormStatus v-else-if="savedCount" :key="savedCount" type="success">
                {{
                    $t('INFO_GEARS_SAVED', {
                        count: savedCount,
                        gearName: lastSavedName,
                    })
                }}
            </FormStatus>
        </template>

        <template #mobile-left>
            <UButton
                color="neutral"
                variant="ghost"
                :label="cancelLabel"
                :disabled="isSaving"
                @click="requestClose"
            />
        </template>
        <template #mobile-right>
            <!-- the text lines up with the fields -->
            <UButton
                color="secondary"
                variant="ghost"
                class="-mr-4 font-semibold"
                :label="$t('ACTION_SAVE')"
                :loading="savingMode === 'close'"
                :disabled="isSaving"
                @click="saveAndClose"
            />
        </template>
        <!-- mousedown.prevent: tapping it must not close the keyboard -->
        <template #mobile-bottom>
            <UButton
                color="secondary"
                size="lg"
                block
                :label="$t('ACTION_SAVE_AND_CREATE_NEXT')"
                :loading="savingMode === 'next'"
                @mousedown.prevent
                @click="saveAndCreateNext"
            />
        </template>

        <!-- Fields stay enabled while saving, as disabling them closes the
             keyboard. New input is ignored instead. -->
        <div
            ref="formRef"
            :class="{ 'pointer-events-none': isSaving }"
            :aria-busy="isSaving"
            @focusin="steppedField = undefined"
            @beforeinput.capture="isSaving && $event.preventDefault()"
        >
            <GearFormField
                v-for="field in MAIN_FIELDS"
                :key="field"
                :field="field"
                :form="form"
                :categories="categories"
                :order="stepOrder"
                :is-stepped="steppedField === field"
                @step="stepTo"
                @enter="onEnter(field)"
            />
            <UCheckbox
                v-if="tripId"
                v-model="form.state.addToGears"
                :label="$t('LABEL_ADD_TO_GEARS')"
                class="mb-4 py-1"
            />
            <section
                class="rounded-xl bg-eg-brown-200/45 dark:bg-surface-subtle"
            >
                <button
                    type="button"
                    class="flex items-start justify-between gap-3 w-full px-4 py-3 rounded-xl text-left"
                    :aria-expanded="isMoreOpen"
                    @click="isMoreOpen = !isMoreOpen"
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
                        @enter="onEnter(field)"
                    />
                </div>
            </section>
        </div>

        <template #footer>
            <UButton
                color="neutral"
                variant="ghost"
                :label="cancelLabel"
                :disabled="isSaving"
                class="mr-auto -ml-3.5"
                @click="requestClose"
            />
            <UButton
                color="neutral"
                variant="outline"
                :label="$t('ACTION_SAVE_AND_CREATE_NEXT')"
                :loading="savingMode === 'next'"
                :disabled="isSaving"
                @click="saveAndCreateNext"
            />
            <UButton
                color="secondary"
                :label="$t('ACTION_SAVE')"
                :loading="savingMode === 'close'"
                :disabled="isSaving"
                @click="saveAndClose"
            />
        </template>
    </FormPanel>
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

const { t } = useI18n();
const { isLargeScreen } = useDeviceMeta();
const { isOpen, category, section, close } = useGearPanel();
const form = useGearForm();
const { hasUnfinished, save, discard } = useCreateGear();

const formRef = ref<HTMLElement | null>(null);
// kept while the panel slides out, when the query is already gone
const isWorn = ref(false);
const isMoreOpen = ref(false);
const savingMode = ref<'close' | 'next' | null>(null);
const isSaving = computed(() => !!savingMode.value);
const hasSaveError = ref(false);
const savedCount = ref(0);
const lastSavedName = ref('');

const cancelLabel = computed(() =>
    t(savedCount.value ? 'ACTION_CLOSE' : 'ACTION_CANCEL'),
);
const categories = computed(() =>
    props.tripId && section.value === 'wornGears'
        ? constants.WEARABLE_GEAR_CATEGORY_KEYS
        : undefined,
);

// the photo has no text field, so the keyboard can't stay open for it
const stepOrder = computed(() =>
    isLargeScreen.value
        ? undefined
        : [...MAIN_FIELDS, ...(isMoreOpen.value ? MORE_FIELDS : [])].filter(
              (field) => field !== 'photo',
          ),
);
const focusField = (field: GearFormField) =>
    formRef.value
        ?.querySelector<HTMLElement>(
            `[data-field="${field}"] :is(input, textarea):not(.field-stop)`,
        )
        ?.focus();
const steppedField = ref<GearFormField>();
const stepTo = (field: GearFormField) => {
    focusField(field); // resets it first
    steppedField.value = field;
};
const focusName = () => focusField('name');

// start over whenever the panel opens, or is opened again for another category
watch(
    () => isOpen.value && `${category.value}/${section.value}`,
    (key) => {
        if (!key) return;
        isWorn.value = !!props.tripId && section.value === 'wornGears';
        const isAllowed =
            !category.value ||
            !categories.value ||
            categories.value.includes(category.value);
        form.reset({ category: isAllowed ? category.value : undefined });
        isMoreOpen.value = false;
        hasSaveError.value = false;
        savedCount.value = 0;
        lastSavedName.value = '';
        focusName();
    },
    { immediate: true },
);

const { confirmLeave } = useUnsavedGuard({
    isActive: () => isOpen.value,
    isDirty: () =>
        isOpen.value &&
        (isSaving.value || form.isDirty.value || hasUnfinished.value),
    onDiscard: discard,
});
const requestClose = () => closeThen();
/** Closes the panel, asking first if needed, and then runs `next`. */
const closeThen = (next?: () => void) => {
    if (isSaving.value) return;
    confirmLeave(async () => {
        await close();
        next?.();
    });
};
defineExpose({ closeThen });

const onEnter = (field: GearFormField) => {
    if (isLargeScreen.value) {
        saveAndClose();
    } else if (field === 'name') {
        // on a phone it's easy to hit return by mistake: never save with it
        focusField('weight');
    }
};

const submit = async (mode: 'close' | 'next') => {
    if (isSaving.value) return false;
    savingMode.value = mode;
    hasSaveError.value = false;
    try {
        if (!(await form.validate())) {
            if (form.getErrors('name').length) {
                focusName();
            } else if (
                MORE_FIELDS.some((field) => form.getErrors(field).length)
            ) {
                isMoreOpen.value = true;
            }
            return false;
        }
        const gearData = form.toGearData();
        const trip = props.tripId
            ? { tripId: props.tripId, section: section.value }
            : undefined;
        if (trip) {
            gearData.isForOneTrip = form.state.addToGears ? undefined : true;
        }
        await save({ gearData, photoFile: form.photoFile.value, trip });
        if (mode === 'next') {
            savedCount.value++;
            lastSavedName.value = gearData.name ?? '';
        }
        form.reset({
            category: form.state.category,
            addToGears: form.state.addToGears,
        });
        return true;
    } catch (error) {
        console.error('Failed to create gear', error);
        hasSaveError.value = true;
        return false;
    } finally {
        savingMode.value = null;
    }
};

const saveAndCreateNext = () => {
    // Moving the focus right away keeps the keyboard open (iOS only allows it
    // inside the tap), and commits what was typed in a number field.
    focusName();
    return submit('next');
};

const saveAndClose = async () => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    if (await submit('close')) await close();
};
</script>
