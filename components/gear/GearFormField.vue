<!-- One field of the gear form, so each layout can order the fields freely -->
<template>
    <FormField
        :label="$t(GEAR_FIELD_LABELS[field])"
        :errors="errors"
        :required="field === 'name'"
        :is-inline="isInline"
        :data-field="field"
        :data-keeps-escape="isAutosaved ? '' : undefined"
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
            :enterkeyhint="isLargeScreen ? undefined : 'next'"
            :highlight="hasError"
            :color="color"
            @keypress.enter="$emit('enter')"
        />

        <UFieldGroup v-else-if="field === 'weight'" class="w-full">
            <UInputNumber
                v-model="state.weight"
                class="w-full"
                :ui="{ base: isInline ? 'text-left px-3.5' : 'text-right' }"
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

        <!-- "+ New category" goes to the bottom of both lists later (2c) -->
        <GearCategoryInput
            v-else-if="field === 'category' && !isLargeScreen"
            v-model="state.category"
            :options="categoryOptions"
        />
        <USelect
            v-else-if="field === 'category'"
            v-model="state.category"
            :items="categoryOptions"
            value-key="value"
            label-key="label"
            :placeholder="$t('ACTION_SELECT_A_CATEGORY')"
            v-model:open="isListOpen"
            :content="{ onCloseAutoFocus }"
            class="w-full"
            @focusin="onFocus"
            @update:open="onListToggle"
        >
            <template #default="{ modelValue }">
                <CategoryLabel
                    v-if="modelValue"
                    :category="modelValue as GearCategory"
                />
                <span v-else class="text-color-lighter">
                    {{ $t('ACTION_SELECT_A_CATEGORY') }}
                </span>
            </template>
            <template #item-label="{ item }">
                <CategoryLabel :category="item.value" />
            </template>
        </USelect>

        <GearBrandDropdown
            v-else-if="field === 'brand'"
            v-model="state.brand"
            :sheet="!isLargeScreen"
            class="w-full"
            @pick="$emit('finish')"
            @keypress.enter="isAutosaved && $emit('enter')"
        />

        <ImageUploadBox
            v-else-if="field === 'photo'"
            :key="form.photoFieldKey.value"
            :width="120"
            :aspect-ratio="1"
            :image-url="photoPreviewUrl"
            :compressor-options="{
                width: constants.LIMIT.gearPhotoWidth,
                height: constants.LIMIT.gearPhotoHeight,
                resize: 'cover',
            }"
            @compressing="form.isPreparingPhoto.value = $event"
            @file-compressed="form.photoFile.value = $event"
            @file-removed="form.photoFile.value = null"
        />

        <UFieldGroup v-else-if="field === 'price'" class="w-full">
            <USelect
                v-model="state.currency"
                :items="currencyOptions"
                label-key="code"
                value-key="code"
                class="w-24 shrink-0"
                :ui="{
                    base: 'px-3 pe-3 justify-center',
                    trailing: 'hidden',
                    content: 'min-w-28 w-auto',
                }"
                :tabindex="-1"
            />
            <UInputNumber
                v-model="state.price"
                :min="0"
                :increment="false"
                :decrement="false"
                :format-options="{
                    maximumFractionDigits:
                        constants.CURRENCIES[state.currency].fraction,
                }"
                :highlight="hasError"
                :color="color"
                class="w-full"
                :ui="{ base: isInline ? 'text-left px-3.5' : 'text-right' }"
                @keypress.enter="$emit('enter')"
            />
        </UFieldGroup>

        <DatePickerInput
            v-else-if="field === 'acquiredDate'"
            v-model="state.acquiredDate"
            :native="!isLargeScreen"
            class="w-full"
            :placeholder="constants.DATE_PLACEHOLDER"
            :open-on-tab="!isAutosaved"
            :default-open="isExpanded"
            @close="$emit('finish')"
        />

        <SuggestInput
            v-else-if="field === 'purchasedFrom'"
            v-model="state.purchasedFrom"
            :sheet="!isLargeScreen"
            :suggestions="purchasedFromOptions"
            :maxlength="constants.LIMIT.maxPurchasedFromLength"
            @pick="$emit('finish')"
            @keypress.enter="$emit('enter')"
        />

        <UInput
            v-else-if="field === 'productUrl'"
            v-model="state.productUrl"
            type="url"
            inputmode="url"
            autocapitalize="off"
            autocomplete="off"
            placeholder="https://"
            class="w-full"
            :maxlength="constants.LIMIT.maxProductUrlLength"
            :highlight="hasError"
            :color="color"
            @keypress.enter="$emit('enter')"
        />

        <OptionSheetInput
            v-else-if="field === 'archiveReason' && !isLargeScreen"
            v-model="state.archiveReason"
            :options="reasonOptions"
        />
        <USelect
            v-else-if="field === 'archiveReason'"
            v-model="state.archiveReason"
            :items="reasonOptions"
            value-key="value"
            label-key="label"
            :default-open="isExpanded"
            class="w-full"
            @update:open="onListToggle"
        />

        <UInput
            v-else-if="field === 'archiveNote'"
            v-model="state.archiveNote"
            class="w-full"
            autocomplete="off"
            :maxlength="constants.LIMIT.maxGearArchiveNoteLength"
            @keypress.enter="$emit('enter')"
        />

        <!-- mousedown.prevent: its buttons leave the focus where it is -->
        <div
            v-else-if="field === 'quantity'"
            @mousedown="
                ($event.target as HTMLElement).closest('button') &&
                $event.preventDefault()
            "
        >
            <UInputNumber
                v-model="state.quantity"
                :min="constants.LIMIT.minQuantity"
                :max="constants.LIMIT.maxQuantity"
                class="w-full"
                :ui="{ base: 'text-center' }"
                :highlight="hasError"
                :color="color"
                @keypress.enter="$emit('enter')"
            />
        </div>

        <UTextarea
            v-else
            v-model="state[field]"
            :maxlength="constants.LIMIT.maxGearDescriptionLength"
            :rows="1"
            autoresize
            class="w-full"
        />
        <FieldStop
            v-if="next && hasStops"
            :index="stopIndex + 1"
            @focus="$emit('step', next)"
        />
    </FormField>
</template>

<script setup lang="ts">
import type { ErrorObject } from '@vuelidate/core';
import { countBy as _countBy } from 'lodash-es';
import {
    GEAR_FIELD_LABELS,
    type GearForm,
    type GearFormField,
} from '~/composables/use-gear-form';

const props = defineProps<{
    field: GearFormField;
    form: GearForm;
    /** Limits the categories to choose from */
    categories?: GearCategory[];
    /** All fields in the order of the previous / next buttons on a phone */
    order?: GearFormField[];
    /** Reached with these buttons instead of tapping it */
    isStepped?: boolean;
    /** The label on the left, as when viewing the gear */
    isInline?: boolean;
    /** Edited on its own: leaving it saves it */
    isAutosaved?: boolean;
    /** Shows the options or the calendar right away */
    isExpanded?: boolean;
    /** Saving it didn't work */
    isFailed?: boolean;
}>();

const emit = defineEmits<{
    enter: [];
    /** Something was picked, or the list to pick from was closed */
    finish: [];
    /** Go to another field, asked for with the buttons above the keyboard */
    step: [field: GearFormField];
}>();

const { isLargeScreen } = useDeviceMeta();
const { t } = useI18n();
const { getCategoryOptions } = useGearCategoryOptions();
const { gears } = storeToRefs(useUserGearsStore());

const state = props.form.state;
const errors = computed(() => [
    ...props.form.getErrors(props.field),
    ...(props.isFailed
        ? [{ $uid: 'failed', $message: t('ERROR_SAVE_GEAR') } as ErrorObject]
        : []),
]);
const isListOpen = ref(!!props.isExpanded);
// fields that are edited on their own do this in `useGearAutosave`
const { onFocus, onCloseAutoFocus } = useOpenOnTab(
    isListOpen,
    () => props.field === 'category' && !props.isAutosaved,
);
const onListToggle = (isOpen: boolean) => !isOpen && emit('finish');
const hasError = computed(() => errors.value.length > 0);
const color = computed(() => (hasError.value ? 'error' : 'primary'));

const categoryOptions = computed(() => getCategoryOptions(props.categories));
const { reasonOptions } = useArchiveReasonOptions();
const currencyOptions = constants.CURRENCY_CODES.map(
    (code) => constants.CURRENCIES[code],
);

const { previous, next, hasStops, stopIndex } = useStepsOfField(
    props,
    (field) => emit('step', field),
);

// most used first
const purchasedFromOptions = computed(() =>
    Object.entries(
        _countBy(gears.value.map((gear) => gear.purchasedFrom).filter(Boolean)),
    )
        .sort(([, a], [, b]) => b - a)
        .map(([text]) => text),
);

// keeps the preview when the field is mounted again
const photoPreviewUrl = ref('');
if (props.field === 'photo') {
    watch(
        props.form.photoFile,
        (file) => {
            URL.revokeObjectURL(photoPreviewUrl.value);
            photoPreviewUrl.value = file ? URL.createObjectURL(file) : '';
        },
        { immediate: true },
    );
    onBeforeUnmount(() => URL.revokeObjectURL(photoPreviewUrl.value));
}
</script>
