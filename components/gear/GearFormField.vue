<!-- One field of the gear form, so each layout can order the fields freely -->
<template>
    <FormField
        :label="$t(GEAR_FIELD_LABELS[field])"
        :errors="errors"
        :required="field === 'name'"
        :data-field="field"
    >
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

        <!-- "+ New category" goes into its #content-bottom slot later (2c) -->
        <USelect
            v-else-if="field === 'category'"
            v-model="state.category"
            :items="categoryOptions"
            value-key="value"
            label-key="label"
            :placeholder="$t('ACTION_SELECT_A_CATEGORY')"
            class="w-full"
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
            <template #item="{ item }">
                <CategoryLabel :category="item.value" />
            </template>
        </USelect>

        <GearBrandDropdown
            v-else-if="field === 'brand'"
            v-model="state.brand"
            class="w-full"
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
                :ui="{ base: 'text-right' }"
                @keypress.enter="$emit('enter')"
            />
        </UFieldGroup>

        <DatePickerInput
            v-else-if="field === 'acquiredDate'"
            v-model="state.acquiredDate"
            class="w-full"
            :placeholder="constants.DATE_PLACEHOLDER"
        />

        <SuggestInput
            v-else-if="field === 'purchasedFrom'"
            v-model="state.purchasedFrom"
            :suggestions="purchasedFromOptions"
            :maxlength="constants.LIMIT.maxPurchasedFromLength"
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

        <UTextarea
            v-else
            v-model="state[field]"
            :maxlength="constants.LIMIT.maxGearDescriptionLength"
            :rows="1"
            autoresize
            class="w-full"
        />
    </FormField>
</template>

<script setup lang="ts">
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
}>();

defineEmits<{ enter: [] }>();

const { isLargeScreen } = useDeviceMeta();
const { getCategoryOptions } = useGearCategoryOptions();
const { gears } = storeToRefs(useUserGearsStore());

const state = props.form.state;
const errors = computed(() => props.form.getErrors(props.field));
const hasError = computed(() => errors.value.length > 0);
const color = computed(() => (hasError.value ? 'error' : 'primary'));

const categoryOptions = computed(() => getCategoryOptions(props.categories));
const currencyOptions = constants.CURRENCY_CODES.map(
    (code) => constants.CURRENCIES[code],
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
