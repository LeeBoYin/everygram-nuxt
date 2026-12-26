<!-- One day or several, with a date field for each -->
<template>
    <SegmentedSelect
        v-model="dateMode"
        :options="dateModeOptions"
        stretch
        class="mb-2 w-full"
    />
    <!-- stacked on phones: a date of the phone doesn't fit into half a line -->
    <div
        v-if="dateMode === 'multi'"
        class="flex items-center gap-2 max-sm:flex-col max-sm:items-stretch"
    >
        <DatePickerInput
            v-model="startDate"
            :native="!isLargeScreen"
            :placeholder="$t('LABEL_START_DATE')"
            :class="['sm:flex-1 min-w-0', FULL_PICKER_CLASS]"
        />
        <span class="text-color-light shrink-0 max-sm:hidden">~</span>
        <DatePickerInput
            v-model="endDate"
            :minDate="minEndDate"
            :native="!isLargeScreen"
            :placeholder="$t('LABEL_END_DATE')"
            :class="['sm:flex-1 min-w-0', FULL_PICKER_CLASS]"
        />
    </div>
    <DatePickerInput
        v-else-if="dateMode === 'single'"
        v-model="startDate"
        :native="!isLargeScreen"
        :placeholder="constants.DATE_PLACEHOLDER"
        class="w-full"
    />
</template>

<script setup lang="ts">
defineProps<{
    minEndDate?: Date;
}>();

const dateMode = defineModel<TripDateMode>('dateMode');
const startDate = defineModel<Date>('startDate');
const endDate = defineModel<Date>('endDate');

// Two fields of a range have no room for the icon of the browser: it
// covers the whole field instead, unseen, so tapping anywhere opens the calendar
const FULL_PICKER_CLASS =
    '[&_input::-webkit-calendar-picker-indicator]:absolute [&_input::-webkit-calendar-picker-indicator]:inset-0 [&_input::-webkit-calendar-picker-indicator]:size-full [&_input::-webkit-calendar-picker-indicator]:opacity-0';

const { isLargeScreen } = useDeviceMeta();
const { t } = useI18n();
const dateModeOptions = computed(() => [
    { label: t('LABEL_ONE_DAY'), value: constants.TRIP_DATE_MODE.single },
    { label: t('LABEL_MULTI_DAY'), value: constants.TRIP_DATE_MODE.multi },
]);
</script>
