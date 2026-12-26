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
        <TripDateFields
            v-model:date-mode="dateMode"
            v-model:start-date="startDate"
            v-model:end-date="endDate"
            :min-end-date="minEndDate"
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

const onTitleFocus = (event: FocusEvent) => {
    if (
        props.selectTitleOnFocus &&
        event.currentTarget instanceof HTMLInputElement
    ) {
        event.currentTarget.select();
    }
};
</script>
