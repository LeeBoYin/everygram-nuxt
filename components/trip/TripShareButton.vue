<template>
    <div>
        <div v-if="isLargeScreen">
            <UPopover :ui="{ content: 'p-4 w-[30rem]' }">
                <UButton
                    type="button"
                    :variant="text ? 'ghost' : outlined ? 'outline' : 'solid'"
                    :color="
                        severity === 'secondary'
                            ? 'secondary'
                            : severity === 'danger'
                              ? 'error'
                              : severity === 'contrast'
                                ? 'neutral'
                                : 'secondary'
                    "
                    :size="
                        size === 'large' ? 'lg' : size === 'small' ? 'sm' : 'lg'
                    "
                    :icon="shareIcon"
                    :label="shareLabel"
                />
                <template #content>
                    <TripShareContent :trip="trip" />
                </template>
            </UPopover>
        </div>
        <div v-else>
            <UButton
                type="button"
                :variant="text ? 'ghost' : outlined ? 'outline' : 'solid'"
                :color="
                    severity === 'secondary'
                        ? 'secondary'
                        : severity === 'danger'
                          ? 'error'
                          : severity === 'contrast'
                            ? 'neutral'
                            : 'secondary'
                "
                :size="size === 'large' ? 'lg' : size === 'small' ? 'sm' : 'lg'"
                :icon="shareIcon"
                square
                :aria-label="shareLabel"
                aria-haspopup="true"
                @click="isOpenBottomMenu = true"
            />
            <BottomSheet
                :isOpen="isOpenBottomMenu"
                :dismissible="
                    !isPublishingTrip(trip.id) && !isUnpublishingTrip(trip.id)
                "
                @close="isOpenBottomMenu = false"
            >
                <TripShareContent :trip="trip" />
            </BottomSheet>
        </div>
    </div>
</template>

<script setup lang="ts">
const props = defineProps<{
    trip: Trip;
    text?: boolean;
    outlined?: boolean;
    raised?: boolean;
    severity?: string;
    size?: 'small' | 'large';
}>();

const { t } = useI18n();
const { isPublishingTrip, isUnpublishingTrip } = useShareTrip();
const shareIcon = computed(() => dataUtils.getTripShareIcon(props.trip));
const shareLabel = computed(() =>
    t(props.trip.isPublished ? 'LABEL_PUBLISHED' : 'ACTION_SHARE'),
);

const { isLargeScreen } = useDeviceMeta();

// mobile menu
const isOpenBottomMenu = ref(false);
</script>
