<template>
    <!-- the calendar of the phone itself -->
    <div v-if="native" class="relative">
        <UInput
            type="date"
            :model-value="formattedDate"
            :min="formatDate(minDate)"
            :class="['w-full', inputClass]"
            :ui="{ base: 'text-left ps-10', leading: 'ps-3' }"
            icon="i-material-symbols-light-calendar-today-outline-rounded"
            @update:model-value="onNativeInput"
        >
            <template v-if="modelValue" #trailing>
                <UButton
                    color="neutral"
                    variant="ghost"
                    size="xs"
                    icon="i-material-symbols-light-close-rounded"
                    aria-label="Clear date"
                    tabindex="-1"
                    @click.stop="clearDate"
                />
            </template>
        </UInput>
        <!-- iOS leaves an empty date field blank -->
        <span
            v-if="!modelValue && isIOS()"
            aria-hidden="true"
            class="absolute inset-y-0 left-10 flex items-center text-base text-color-lighter pointer-events-none"
        >
            {{ placeholder }}
        </span>
    </div>
    <UPopover v-else v-model:open="isOpen">
        <UInput
            :model-value="formattedDate"
            readonly
            :placeholder="placeholder"
            :class="['cursor-pointer', inputClass]"
            :ui="{
                base: 'cursor-pointer text-left ps-10',
                leading: 'ps-3',
            }"
            icon="i-material-symbols-light-calendar-today-outline-rounded"
            @click="isOpen = true"
        >
            <template v-if="modelValue" #trailing>
                <UButton
                    color="neutral"
                    variant="ghost"
                    size="xs"
                    icon="i-material-symbols-light-close-rounded"
                    aria-label="Clear date"
                    @click.stop="clearDate"
                />
            </template>
        </UInput>
        <template #content>
            <div class="p-2">
                <UCalendar
                    :model-value="calendarValue"
                    :min-value="minCalendarValue"
                    @update:model-value="onSelectCalendarDate"
                />
            </div>
        </template>
    </UPopover>
</template>

<script setup lang="ts">
import { CalendarDate, type DateValue } from '@internationalized/date';

const props = defineProps<{
    modelValue?: Date;
    placeholder?: string;
    minDate?: Date;
    inputClass?: string;
    /** Uses the date field of the phone instead of our own calendar */
    native?: boolean;
}>();

const emit = defineEmits<{
    'update:modelValue': [value: Date | undefined];
}>();

const isOpen = ref(false);

const toCalendarDate = (date?: Date): CalendarDate | undefined => {
    if (!date || Number.isNaN(date.getTime())) {
        return undefined;
    }
    return new CalendarDate(
        date.getFullYear(),
        date.getMonth() + 1,
        date.getDate(),
    );
};

const toLocalDate = (value: DateValue): Date => {
    return new Date(value.year, value.month - 1, value.day);
};

const calendarValue = computed(() => toCalendarDate(props.modelValue));
const minCalendarValue = computed(() => toCalendarDate(props.minDate));

const formatDate = (date?: Date) => {
    if (!date || Number.isNaN(date.getTime())) {
        return '';
    }
    const y = String(date.getFullYear()).padStart(4, '0');
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
};
const formattedDate = computed(() => formatDate(props.modelValue));

const onNativeInput = (value: unknown) => {
    const [year, month, day] = String(value ?? '')
        .split('-')
        .map(Number);
    emit(
        'update:modelValue',
        year && month && day ? new Date(year, month - 1, day) : undefined,
    );
};

const onSelectCalendarDate = (value: unknown) => {
    if (!value || Array.isArray(value) || typeof value !== 'object') {
        return;
    }
    if ('year' in value && 'month' in value && 'day' in value) {
        emit('update:modelValue', toLocalDate(value as DateValue));
        isOpen.value = false;
    }
};

const clearDate = () => {
    emit('update:modelValue', undefined);
};
</script>
