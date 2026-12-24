<!-- The photos of a public trip -->
<template>
    <div>
        <PhotoGrid :photos="photos" size="md" @open="openPhoto" />
        <PhotoLightbox
            v-model:index="index"
            :open="isOpen"
            :title="tripShare.title"
            :photos="photos"
            @close="isOpen = false"
        />
    </div>
</template>

<script setup lang="ts">
const props = defineProps<{ tripShare: TripShare }>();

const { toViewerPhoto } = usePhotoTagLabels();
const photos = computed(() => {
    const { gears, wornGears, consumables } = props.tripShare;
    const items = {
        gears: { ...gears, ...wornGears },
        consumables: consumables ?? {},
    };
    return (props.tripShare.photos ?? []).map((photo) =>
        toViewerPhoto(photo, items),
    );
});

const isOpen = ref(false);
const index = ref(0);
const openPhoto = (photoIndex: number) => {
    index.value = photoIndex;
    isOpen.value = true;
    analyticsUtils.log(constants.ANALYTICS_EVENTS.OPEN_TRIP_PHOTO, {
        source: 'trip-share',
    });
};
</script>
