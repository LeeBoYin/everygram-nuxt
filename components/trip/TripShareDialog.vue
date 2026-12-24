<!-- Shares a trip from the list: a dialog on desktop, a sheet on phones -->
<template>
    <UModal
        v-if="isLargeScreen"
        :open="!!trip"
        :title="$t('ACTION_SHARE')"
        :ui="{ content: 'sm:max-w-[30rem]' }"
        @update:open="(value: boolean) => !value && $emit('close')"
    >
        <template #body>
            <TripShareContent v-if="trip" :trip="trip" />
        </template>
    </UModal>
    <BottomSheet v-else :isOpen="!!trip" @close="$emit('close')">
        <TripShareContent v-if="trip" :trip="trip" />
    </BottomSheet>
</template>

<script setup lang="ts">
defineProps<{ trip?: Trip }>();
defineEmits<{ close: [] }>();

const { isLargeScreen } = useDeviceMeta();
</script>
