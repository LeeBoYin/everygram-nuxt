<template>
    <UTooltip
        v-if="formattedString"
        :text="formatDateString(date)"
        :content="{ side: 'bottom' }"
    >
        <InlineText :text="formattedString" />
    </UTooltip>
</template>

<script lang="ts" setup>
const props = defineProps<{
    date: string;
}>();

const { formatAcquiredDate, formatDateString } = useLangUtils();
const formattedString = computed(() => {
    return props.date ? formatAcquiredDate(props.date) : null;
});
</script>
