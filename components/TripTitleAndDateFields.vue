<template>
    <FormField :label="$t('LABEL_NAME')" :errors="titleErrors" required>
        <UInput
            v-model="title"
            class="w-full"
            :minlength="constants.LIMIT.minNameLength"
            :maxlength="constants.LIMIT.maxNameLength"
            :autofocus="autofocus"
            :highlight="titleInvalid"
            :color="titleInvalid ? 'error' : 'primary'"
            @focus.once="onTitleFocus"
            @keypress.enter="emit('submit')"
        />
    </FormField>

    <FormField
        :label="
            dateMode === 'multi'
                ? $t('LABEL_TRIP_DATES')
                : $t('LABEL_TRIP_DATE')
        "
    >
        <SegmentedSelect
            v-model="dateMode"
            :options="dateModeOptions"
            stretch
            class="mb-2 w-full"
        />
        <div v-if="dateMode === 'multi'" class="flex items-center gap-2">
            <DatePickerInput
                v-model="startDate"
                :placeholder="constants.DATE_PLACEHOLDER"
                class="flex-1 min-w-0"
            />
            <span class="text-color-light shrink-0">~</span>
            <DatePickerInput
                v-model="endDate"
                :minDate="minEndDate"
                :placeholder="constants.DATE_PLACEHOLDER"
                class="flex-1 min-w-0"
            />
        </div>
        <DatePickerInput
            v-else-if="dateMode === 'single'"
            v-model="startDate"
            :placeholder="constants.DATE_PLACEHOLDER"
            class="w-full"
        />
    </FormField>
</template>

<script setup lang="ts">
import type { ErrorObject } from '@vuelidate/core';

const props = defineProps<{
    titleErrors: ErrorObject[];
    titleInvalid: boolean;
    autofocus?: boolean;
    selectTitleOnFocus?: boolean;
    minEndDate?: Date;
}>();
const emit = defineEmits<{
    submit: [];
}>();

const title = defineModel<string>('title', { required: true });
const dateMode = defineModel<TripDateMode>('dateMode');
const startDate = defineModel<Date>('startDate');
const endDate = defineModel<Date>('endDate');

const { t } = useI18n();
const dateModeOptions = computed(() => [
    { label: t('LABEL_ONE_DAY'), value: constants.TRIP_DATE_MODE.single },
    { label: t('LABEL_MULTI_DAY'), value: constants.TRIP_DATE_MODE.multi },
]);

const onTitleFocus = (event: FocusEvent) => {
    if (
        props.selectTitleOnFocus &&
        event.currentTarget instanceof HTMLInputElement
    ) {
        event.currentTarget.select();
    }
};
</script>
