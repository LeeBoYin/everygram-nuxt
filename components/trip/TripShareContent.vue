<template>
    <div class="flex flex-col gap-4">
        <h3 class="py-2">
            {{
                trip.isPublished
                    ? $t('INFO_SHARE_THIS_TRIP_BY_THIS_LINK')
                    : $t('INFO_PUBLISH_TO_WEB')
            }}
        </h3>
        <template v-if="trip.isPublished">
            <UFieldGroup class="w-full">
                <UInput :model-value="tripShareLink" readonly class="w-full" />
                <UButton square @click="onCopyLink">
                    <i :class="copyIcon" />
                </UButton>
            </UFieldGroup>
            <div class="flex flex-col lg:flex-row-reverse gap-2">
                <UButton
                    :label="$t('ACTION_VIEW_SHARED_TRIP_PAGE')"
                    class="rounded-full w-full justify-center"
                    @click="() => onViewSharedTrip()"
                />
                <UButton
                    :label="$t('ACTION_UNPUBLISH')"
                    variant="outline"
                    class="rounded-full w-full justify-center"
                    @click="() => unpublishTrip(trip)"
                />
            </div>
        </template>
        <template v-else>
            <p>
                {{ $t('INFO_PUBLISH_TO_WEB_DESC') }}
            </p>
            <UButton
                :label="$t('ACTION_PUBLISH')"
                class="rounded-full w-full justify-center"
                @click="() => publishTrip(trip)"
            />
        </template>
    </div>
</template>

<script setup lang="ts">
const props = defineProps<{
    trip: Trip;
}>();

const copyIcon = ref('pi pi-copy');

const tripShareLink = computed(() => {
    return `${window.location.origin}/trip-share/${props.trip.id}`;
});

const { publishTrip, unpublishTrip } = useShareTrip();

const onCopyLink = () => {
    utils.copyToClipboard(tripShareLink.value);
    copyIcon.value = 'pi pi-check';
    setTimeout(() => {
        copyIcon.value = 'pi pi-copy';
    }, 1000);
    analyticsUtils.log(constants.ANALYTICS_EVENTS.COPY_SHARE_TRIP_LINK, {
        trip_id: props.trip.id,
    });
};
const onViewSharedTrip = () => {
    window.open(tripShareLink.value, '_blank');
};
</script>
