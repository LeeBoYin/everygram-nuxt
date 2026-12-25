<!-- The photos of the user's own trip: adds, sorts, deletes and tags them -->
<template>
    <div v-if="store.isReady">
        <PhotoGrid
            v-if="photos.length || pendingIds.length"
            :photos="photos"
            :size="compact ? 'sm' : 'lg'"
            sortable
            @open="openPhoto"
            @sort="onSort"
        >
            <div
                v-for="id in pendingIds"
                :key="id"
                role="status"
                :aria-label="$t('INFO_UPLOADING_PHOTO')"
                class="grid place-items-center aspect-square rounded-lg lg:rounded-xl bg-surface-subtle"
            >
                <UIcon
                    name="i-lucide-loader-circle"
                    class="size-7 animate-spin text-color-lighter"
                />
            </div>
            <button
                v-if="freeCount"
                type="button"
                class="flex flex-col items-center justify-center gap-1 aspect-square rounded-lg lg:rounded-xl border border-dashed border-surface-border text-sm text-color-light cursor-pointer outline-none hover:bg-surface-subtle focus-visible:ring-2 focus-visible:ring-primary transition-colors"
                :aria-label="$t('ACTION_ADD_PHOTO')"
                @click="openFilePicker"
            >
                <UIcon
                    name="i-material-symbols-light-add-photo-alternate-outline-rounded"
                    class="size-8 text-color-lighter"
                />
                <template v-if="!compact">{{
                    $t('ACTION_ADD_PHOTO')
                }}</template>
            </button>
        </PhotoGrid>
        <button
            v-else
            type="button"
            :class="compact ? 'w-fit' : 'w-full'"
            class="flex items-center gap-3 px-4 py-3 rounded-xl border border-dashed border-surface-border text-left cursor-pointer outline-none hover:bg-surface-subtle focus-visible:ring-2 focus-visible:ring-primary transition-colors"
            @click="openFilePicker"
        >
            <UIcon
                name="i-material-symbols-light-add-photo-alternate-outline-rounded"
                class="size-8 shrink-0 text-color-lighter"
            />
            <span>
                <span class="block text-base text-color">
                    {{ $t('ACTION_ADD_TRIP_PHOTOS') }}
                </span>
                <span class="block text-sm text-color-light">
                    {{
                        $t('INFO_TRIP_PHOTOS_HINT', {
                            max: constants.LIMIT.maxTripPhotos,
                        })
                    }}
                </span>
            </span>
        </button>
        <input
            ref="fileInput"
            type="file"
            class="hidden"
            accept="image/*"
            multiple
            data-testid="trip-photo-input"
            @change="onFilesChange"
        />

        <PhotoLightbox
            v-model:index="index"
            :open="isOpen"
            :title="trip.title"
            :photos="photos"
            :is-editing="isEditing"
            removable
            :pending-position="pendingPosition"
            @close="isOpen = false"
            @stop-editing="isEditing = false"
            @place="onPlace"
            @move="onMoveTag"
            @remove="onRemoveTag"
        >
            <template #actions>
                <UButton
                    v-if="isEditing"
                    color="neutral"
                    variant="solid"
                    :label="$t('ACTION_DONE')"
                    @click="isEditing = false"
                />
                <template v-else>
                    <UTooltip
                        v-if="viewerPhoto?.tags.length"
                        :text="$t('ACTION_SHARE_PHOTO')"
                    >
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
                    <MoreActionsMenuButton
                        text
                        size="large"
                        is-flat
                        :items="menuItems"
                    />
                </template>
            </template>
            <template #footer>
                <UButton
                    v-if="!isEditing"
                    color="neutral"
                    :variant="viewerPhoto?.tags.length ? 'ghost' : 'solid'"
                    class="shrink-0"
                    icon="i-material-symbols-light-sell-outline"
                    :label="
                        $t(
                            viewerPhoto?.tags.length
                                ? 'ACTION_ADD_TAGS'
                                : 'ACTION_TAG_GEARS',
                        )
                    "
                    @click="isEditing = true"
                />
                <template v-else-if="isFull">
                    {{
                        $t('INFO_TAGS_FULL', {
                            max: constants.LIMIT.maxTagsPerPhoto,
                        })
                    }}
                </template>
                <template v-else>{{ $t('INFO_TAG_HINT') }}</template>
            </template>
        </PhotoLightbox>
        <LazyPhotoShareEditor
            v-if="isSharing && viewerPhoto"
            :photo="viewerPhoto"
            :details="shareDetails"
            :title="trip.title"
            @close="isSharing = false"
        />
        <TripPhotoTagPicker
            :open="!!pendingPosition"
            :trip="trip"
            :tags="viewerPhoto?.tags"
            @close="pendingPosition = undefined"
            @select="onSelectItem"
        />
    </div>
</template>

<script setup lang="ts">
import type { ViewerTag } from '~/composables/use-photo-tag-labels';

type Position = { x: number; y: number };

const props = defineProps<{
    trip: Trip;
    /** Small thumbnails, inside of the header */
    compact?: boolean;
}>();

const { t } = useI18n();
const { gearMap } = storeToRefs(useUserGearsStore());
const store = useUserTripPhotos();
const { pendingIds, freeCount, uploadPhotos } = useTripPhotoUpload(
    computed(() => props.trip.id),
);
const { toViewerPhoto, getTaggableItems } = usePhotoTagLabels();
const { showStatus } = useStatusChip();
const { errorToast } = useErrorToast();
const confirm = useConfirmDialog();

const tripPhotos = computed(() => store.getPhotosOfTrip(props.trip.id));
const photos = computed(() => {
    const items = getTaggableItems(props.trip, gearMap.value);
    return tripPhotos.value.map((photo) => toViewerPhoto(photo, items));
});

const fileInput = useTemplateRef('fileInput');
const openFilePicker = () => {
    if (!navigator.onLine) return errorToast('Offline');
    fileInput.value?.click();
};
const onFilesChange = (event: Event) => {
    const input = event.target as HTMLInputElement;
    const files = [...(input.files ?? [])];
    input.value = ''; // the same file can be chosen again
    if (files.length) uploadPhotos(files);
};

const isOpen = ref(false);
const isEditing = ref(false);
const index = ref(0);
const openPhoto = (photoIndex: number) => {
    index.value = photoIndex;
    isEditing.value = false;
    isOpen.value = true;
    analyticsUtils.log(constants.ANALYTICS_EVENTS.OPEN_TRIP_PHOTO, {
        source: 'trip',
    });
};
const photo = computed(() => tripPhotos.value[index.value]);
const isFull = computed(
    () => (photo.value?.tags.length ?? 0) >= constants.LIMIT.maxTagsPerPhoto,
);
watch(
    () => tripPhotos.value.length,
    (length) => {
        if (!length) isOpen.value = false;
    },
);

/** Shown at once by the local cache; failures are told afterwards */
const save = async (action: () => Promise<unknown>) => {
    // a write would wait for the connection instead of failing
    if (!navigator.onLine) {
        errorToast('Offline');
        return false;
    }
    try {
        await action();
        return true;
    } catch (error) {
        errorToast(t('ERROR_SAVE_GEAR'), error);
        return false;
    }
};

const move = (direction: -1 | 1) => {
    const movedPhoto = photo.value;
    if (!movedPhoto) return;
    save(() => store.movePhoto(movedPhoto, direction));
};
const onSort = (from: number, to: number) => {
    const movedPhoto = tripPhotos.value[from];
    if (movedPhoto) save(() => store.movePhotoTo(movedPhoto, to));
};
const confirmDelete = () => {
    const deletedPhoto = photo.value;
    if (!deletedPhoto) return;
    confirm.require({
        header: t('ACTION_REMOVE_PHOTO'),
        message: t('MESSAGE_CONFIRM_REMOVE_PHOTO'),
        icon: 'i-material-symbols-light-warning-outline-rounded',
        acceptColor: 'error',
        acceptVariant: 'outline',
        acceptLabel: t('ACTION_REMOVE'),
        accept: () => save(() => store.deletePhoto(deletedPhoto.id)),
    });
};
const menuItems = computed<AppMenuItem[]>(() => [
    ...(index.value > 0
        ? [
              {
                  icon: 'i-material-symbols-light-arrow-back-rounded',
                  label: t('ACTION_MOVE_PHOTO_EARLIER'),
                  command: () => move(-1),
              },
          ]
        : []),
    ...(index.value < photos.value.length - 1
        ? [
              {
                  icon: 'i-material-symbols-light-arrow-forward-rounded',
                  label: t('ACTION_MOVE_PHOTO_LATER'),
                  command: () => move(1),
              },
          ]
        : []),
    {
        icon: 'i-material-symbols-light-delete-outline-rounded',
        label: t('ACTION_REMOVE_PHOTO'),
        color: 'error',
        command: confirmDelete,
    },
]);

const isSharing = ref(false);
const viewerPhoto = computed(() => photos.value[index.value]);
/** What the share image shows of each tag */
const shareDetails = computed(() =>
    Object.fromEntries(
        (viewerPhoto.value?.tags ?? []).map(
            ({ id, type, itemId, name, brand }) => {
                const { gears, wornGears, consumables } = props.trip;
                const item =
                    type === 'gear'
                        ? gearMap.value[itemId]
                        : consumables[itemId];
                const quantity =
                    type === 'gear'
                        ? (gears[itemId]?.quantity ?? 0) +
                          (wornGears[itemId]?.quantity ?? 0)
                        : (consumables[itemId]?.quantity ?? 1);
                return [
                    id,
                    {
                        name,
                        brand,
                        weight: Number(item?.weight) || 0,
                        quantity,
                    },
                ];
            },
        ),
    ),
);

const pendingPosition = ref<Position>();
const onPlace = (position: Position) => {
    if (!isFull.value) pendingPosition.value = position;
};
const onSelectItem = (
    item: Pick<TripPhotoTag, 'type' | 'itemId'>,
    section?: TripGearType,
) => {
    const position = pendingPosition.value;
    const taggedPhoto = photo.value;
    pendingPosition.value = undefined;
    if (!position || !taggedPhoto) return;
    save(() => {
        const saving = store.addTag(
            taggedPhoto,
            { id: crypto.randomUUID(), ...item, ...position },
            section,
        );
        if (section) {
            showStatus(
                t('FEEDBACK_GEAR_ADDED_TO_TRIP', {
                    gearName: gearMap.value[item.itemId]?.name,
                }),
                { isInPanel: true },
            );
        }
        return saving;
    }).then((isSaved) => {
        if (!isSaved) return;
        analyticsUtils.log(constants.ANALYTICS_EVENTS.TAG_TRIP_PHOTO);
        // the gear wasn't in the trip before
        if (section) {
            analyticsUtils.log(constants.ANALYTICS_EVENTS.ADD_GEAR_TO_TRIP, {
                source: 'photo',
            });
        }
    });
};
const onMoveTag = (tag: ViewerTag, position: Position) => {
    const id = photo.value?.id;
    if (id) save(() => store.moveTag(id, tag.id, position));
};
const onRemoveTag = ({ id: tagId }: ViewerTag) => {
    const taggedPhoto = photo.value;
    const tag = taggedPhoto?.tags.find(({ id }) => id === tagId);
    if (!taggedPhoto || !tag) return;
    save(() => {
        const saving = store.removeTag(taggedPhoto.id, tagId);
        showStatus(t('FEEDBACK_TAG_REMOVED'), {
            isInPanel: true,
            undo: () => save(() => store.addTag(taggedPhoto, tag)),
        });
        return saving;
    });
};
</script>
