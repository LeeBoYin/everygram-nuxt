<template>
    <UPopover v-model:open="isOpen">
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

const formattedDate = computed(() => {
    if (!props.modelValue || Number.isNaN(props.modelValue.getTime())) {
        return '';
    }
    const y = props.modelValue.getFullYear();
    const m = String(props.modelValue.getMonth() + 1).padStart(2, '0');
    const d = String(props.modelValue.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
});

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
