<template>
    <div
        v-if="formattedDate"
        class="trip-date inline-flex w-fit self-start items-center gap-1.5 text-sm text-color-light bg-surface-subtle rounded-md px-1.5 py-0.5 tabular-nums"
    >
        <UIcon
            name="i-material-symbols-light-calendar-today-outline-rounded"
            class="size-4 text-color-lighter shrink-0"
        />
        <span>{{ formattedDate }}</span>
        <template v-if="trip.dateMode === 'multi'">
            <span>· {{ $t('INFO_DAYS', { num: days }, days) }}</span>
        </template>
    </div>
</template>

<script lang="ts" setup>
const props = defineProps<{
    trip: Trip | TripShare;
}>();
const formattedDate = computed(() => dataUtils.formatTripDate(props.trip));
const days = computed(() => dataUtils.getTripDays(props.trip));
</script>
