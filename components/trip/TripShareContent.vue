<template>
    <div class="flex flex-col gap-4">
        <h3 class="text-lg font-semibold text-color">
            {{
                trip.isPublished
                    ? $t('INFO_SHARE_THIS_TRIP_BY_THIS_LINK')
                    : $t('INFO_PUBLISH_TO_WEB')
            }}
        </h3>
        <template v-if="trip.isPublished">
            <InputWithButton
                :model-value="tripShareLink"
                readonly
                size="lg"
                class="w-full"
                show-on-phones
                :button-icon="copyIcon"
                :button-label="
                    copied ? $t('FEEDBACK_LINK_COPIED') : $t('ACTION_COPY_LINK')
                "
                @button-click="onCopyLink"
            />
            <div class="flex flex-col lg:flex-row-reverse gap-2.5">
                <UButton
                    :to="
                        isPublishing || isUnpublishing
                            ? undefined
                            : `/trip-share/${trip.id}`
                    "
                    color="secondary"
                    :loading="isPublishing"
                    :disabled="isPublishing || isUnpublishing"
                    :label="$t('ACTION_VIEW_SHARED_TRIP_PAGE')"
                    class="w-full justify-center"
                />
                <UButton
                    color="neutral"
                    variant="outline"
                    :loading="isUnpublishing"
                    :disabled="isPublishing || isUnpublishing"
                    :label="$t('ACTION_UNPUBLISH')"
                    class="w-full justify-center"
                    @click="() => unpublishTrip(trip)"
                />
            </div>
        </template>
        <template v-else>
            <p class="text-base text-color-light leading-relaxed">
                {{ $t('INFO_PUBLISH_TO_WEB_DESC') }}
            </p>
            <UButton
                color="secondary"
                :loading="isPublishing"
                :disabled="isPublishing"
                :label="$t('ACTION_PUBLISH')"
                class="w-full justify-center"
                @click="() => publishTrip(trip)"
            />
        </template>
    </div>
</template>

<script setup lang="ts">
const props = defineProps<{
    trip: Trip;
}>();

const copied = ref(false);
const copyIcon = computed(() =>
    copied.value
        ? 'i-material-symbols-light-check-rounded'
        : 'i-material-symbols-light-content-copy-outline-rounded',
);

const tripShareLink = computed(() => {
    const origin = import.meta.client ? window.location.origin : '';
    return `${origin}/trip-share/${props.trip.id}`;
});

const { publishTrip, unpublishTrip, isPublishingTrip, isUnpublishingTrip } =
    useShareTrip();

const isPublishing = computed(() => isPublishingTrip(props.trip.id));
const isUnpublishing = computed(() => isUnpublishingTrip(props.trip.id));

const onCopyLink = () => {
    utils.copyToClipboard(tripShareLink.value);
    copied.value = true;
    setTimeout(() => {
        copied.value = false;
    }, 1000);
    analyticsUtils.log(constants.ANALYTICS_EVENTS.COPY_SHARE_TRIP_LINK, {
        trip_id: props.trip.id,
    });
};
</script>
