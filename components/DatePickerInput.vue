<template>
    <!-- the calendar of the phone itself -->
    <div v-if="native" class="relative">
        <UInput
            type="date"
            :model-value="formattedDate"
            :min="formatDate(minDate)"
            :class="['w-full', inputClass]"
            :ui="{
                base: 'text-left ps-10 whitespace-nowrap [&::-webkit-date-and-time-value]:text-left [&::-webkit-date-and-time-value]:m-0',
                leading: 'ps-3',
            }"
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
    <UPopover
        v-else
        v-model:open="isOpen"
        :content="
            defaultOpen || openOnTab
                ? { onOpenAutoFocus: focusDay, onCloseAutoFocus }
                : undefined
        "
    >
        <!-- the popover makes it a button otherwise, which has no placeholder -->
        <UInput
            type="text"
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
            @focus="onFocus"
            @keydown.enter.prevent="isOpen = true"
            @keydown.space.prevent="isOpen = true"
        >
            <template v-if="modelValue" #trailing>
                <UButton
                    color="neutral"
                    variant="ghost"
                    size="xs"
                    icon="i-material-symbols-light-close-rounded"
                    aria-label="Clear date"
                    :tabindex="openOnTab ? -1 : undefined"
                    @click.stop="clearDate"
                />
            </template>
        </UInput>
        <template #content>
            <div ref="calendarRef" class="p-2">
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
    /** Opens the calendar right away */
    defaultOpen?: boolean;
    /** Opens the calendar when Tab gets there */
    openOnTab?: boolean;
}>();

const emit = defineEmits<{
    'update:modelValue': [value: Date | undefined];
    /** The calendar was closed, or the date was cleared */
    close: [];
}>();

const isOpen = ref(!!props.defaultOpen);
const { onFocus, onCloseAutoFocus } = useOpenOnTab(
    isOpen,
    () => !!props.openOnTab && !props.native,
);
// a day instead of the first button, to pick one with the arrow keys
const calendarRef = ref<HTMLElement | null>(null);
const focusDay = (event: Event) => {
    const day = calendarRef.value?.querySelector<HTMLElement>(
        '[data-reka-calendar-cell-trigger][tabindex="0"]',
    );
    if (!day) return;
    event.preventDefault();
    day.focus();
};
watch(isOpen, (open) => !open && emit('close'));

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
    if (!isOpen.value) emit('close');
};
</script>
