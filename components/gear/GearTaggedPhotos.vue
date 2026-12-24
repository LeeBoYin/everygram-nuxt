<!-- The photos of all trips where a gear is tagged, latest trip first -->
<template>
    <div v-if="items.length">
        <FormField :label="$t('LABEL_TAGGED_PHOTOS')" is-inline is-stacked>
            <PhotoGrid :photos="photos" @open="openPhoto" />
        </FormField>
        <PhotoLightbox
            v-model:index="index"
            :open="isOpen"
            :title="current?.trip.title ?? ''"
            :photos="photos"
            :highlight="{ type: 'gear', itemId: gearId }"
            @close="isOpen = false"
        >
            <template v-if="current" #footer>
                <NuxtLink
                    :to="`/trip/${current.trip.id}`"
                    class="flex items-center gap-1 min-w-0 text-base text-color underline-offset-4 hover:underline"
                    @click="onOpenTrip"
                >
                    <span class="truncate">{{ current.trip.title }}</span>
                    <UIcon
                        name="i-material-symbols-light-chevron-right-rounded"
                        class="size-5 shrink-0"
                    />
                </NuxtLink>
            </template>
        </PhotoLightbox>
    </div>
</template>

<script setup lang="ts">
import { isTagOf } from '~/utils/photo-tags';

const props = defineProps<{
    gearId: string;
    /** Trips using the gear, in display order */
    trips: Trip[];
    /** The trip of the page: its link closes the gear instead */
    tripId?: string;
}>();
const emit = defineEmits<{ close: [event: Event] }>();

const { gearMap } = storeToRefs(useUserGearsStore());
const store = useUserTripPhotos();
const { toViewerPhoto, getTaggableItems } = usePhotoTagLabels();

const items = computed(() =>
    props.trips.flatMap((trip) => {
        const taggable = getTaggableItems(trip, gearMap.value);
        return store
            .getPhotosOfTrip(trip.id)
            .filter(({ tags }) =>
                tags.some((tag) =>
                    isTagOf(tag, { type: 'gear', itemId: props.gearId }),
                ),
            )
            .map((photo) => ({ trip, photo: toViewerPhoto(photo, taggable) }));
    }),
);
const photos = computed(() => items.value.map(({ photo }) => photo));

const isOpen = ref(false);
const index = ref(0);
const current = computed(() => items.value[index.value]);
const openPhoto = (photoIndex: number) => {
    index.value = photoIndex;
    isOpen.value = true;
};
watch(
    () => props.gearId,
    () => (isOpen.value = false),
);
const onOpenTrip = (event: Event) => {
    isOpen.value = false;
    if (current.value?.trip.id === props.tripId) emit('close', event);
};
</script>
