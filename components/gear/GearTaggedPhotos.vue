<!-- The photos of all trips where a gear is tagged, latest trip first -->
<template>
    <div v-if="items.length">
        <FormField :label="$t('LABEL_TAGGED_PHOTOS')" is-inline is-stacked>
            <!-- as far from the title as the trips are from theirs -->
            <PhotoGrid
                class="mt-2"
                :photos="photos"
                :highlight="highlight"
                :limit="isExpanded ? undefined : MAX_COLLAPSED"
                @open="openPhoto"
            />
            <UButton
                v-if="!isExpanded && photos.length > MAX_COLLAPSED"
                color="neutral"
                variant="ghost"
                class="mt-1 -ml-4"
                :label="$t('ACTION_SHOW_ALL_PHOTOS', { count: photos.length })"
                @click="isExpanded = true"
            />
        </FormField>
        <PhotoLightbox
            v-model:index="index"
            :open="isOpen"
            :title="current?.trip.title ?? ''"
            :photos="photos"
            :highlight="highlight"
            @close="isOpen = false"
        >
            <template v-if="current" #actions>
                <UTooltip :text="$t('ACTION_SHARE_PHOTO')">
                    <UButton
                        color="neutral"
                        variant="ghost"
                        size="lg"
                        square
                        icon="i-material-symbols-light-ios-share-rounded"
                        :aria-label="$t('ACTION_SHARE_PHOTO')"
                        @click="isSharing = true"
                    />
                </UTooltip>
            </template>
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
        <LazyPhotoShareEditor
            v-if="isSharing && current"
            :photo="current.photo"
            :details="getShareDetails(current.photo.tags, current.trip)"
            :title="current.trip.title"
            @close="isSharing = false"
        />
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
const { toViewerPhoto, getTaggableItems, getShareDetails } =
    usePhotoTagLabels();

const MAX_COLLAPSED = 6; // two rows
const isExpanded = ref(false);
const highlight = computed(() => ({
    type: 'gear' as const,
    itemId: props.gearId,
}));

const items = computed(() =>
    props.trips.flatMap((trip) => {
        const taggable = getTaggableItems(trip, gearMap.value);
        return store
            .getPhotosOfTrip(trip.id)
            .filter(({ tags }) =>
                tags.some((tag) => isTagOf(tag, highlight.value)),
            )
            .map((photo) => ({ trip, photo: toViewerPhoto(photo, taggable) }));
    }),
);
const photos = computed(() => items.value.map(({ photo }) => photo));

const isOpen = ref(false);
const isSharing = ref(false);
const index = ref(0);
const current = computed(() => items.value[index.value]);
const openPhoto = (photoIndex: number) => {
    index.value = photoIndex;
    isOpen.value = true;
    analyticsUtils.log(constants.ANALYTICS_EVENTS.OPEN_TRIP_PHOTO, {
        source: 'gear',
    });
};
watch(
    () => props.gearId,
    () => {
        isOpen.value = false;
        isSharing.value = false;
        isExpanded.value = false;
    },
);
const onOpenTrip = (event: Event) => {
    isOpen.value = false;
    if (current.value?.trip.id === props.tripId) emit('close', event);
};
</script>
