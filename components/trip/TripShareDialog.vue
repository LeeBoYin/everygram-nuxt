<!-- Shares a trip from the list: a dialog on desktop, a sheet on phones -->
<template>
    <UModal
        v-if="isLargeScreen"
        :open="!!trip"
        :title="$t('ACTION_SHARE')"
        :ui="{ content: 'sm:max-w-[30rem]' }"
        :dismissible="!isProcessing"
        @update:open="
            (value: boolean) => !value && !isProcessing && $emit('close')
        "
    >
        <template #body>
            <TripShareContent v-if="trip" :trip="trip" />
        </template>
    </UModal>
    <BottomSheet
        v-else
        :isOpen="!!trip"
        :dismissible="!isProcessing"
        @close="$emit('close')"
    >
        <TripShareContent v-if="trip" :trip="trip" />
    </BottomSheet>
</template>

<script setup lang="ts">
const props = defineProps<{ trip?: Trip }>();
defineEmits<{ close: [] }>();

const { isLargeScreen } = useDeviceMeta();
const { isPublishingTrip, isUnpublishingTrip } = useShareTrip();
const isProcessing = computed(
    () =>
        !!props.trip &&
        (isPublishingTrip(props.trip.id) || isUnpublishingTrip(props.trip.id)),
);
</script>
