<!--
    Changes and removes the cover of a trip. Placed on the cover, inside of a
    `group/cover`: with a mouse they show when it is over the cover.
-->
<template>
    <div
        :class="[
            'flex justify-end gap-2 transition-opacity',
            {
                '[@media(hover:hover)]:opacity-0 group-hover/cover:opacity-100 group-focus-within/cover:opacity-100 has-disabled:opacity-100':
                    trip.bannerImage,
            },
        ]"
    >
        <ImageUploadButton
            :path="`${constants.STORAGE_PATH.TRIP}/${trip.id}`"
            :label="
                trip.bannerImage
                    ? $t('ACTION_CHANGE_COVER')
                    : $t('ACTION_ADD_COVER')
            "
            severity="contrast"
            outlined
            button-class="h-10 px-3.5"
            @upload-complete="onUpload"
        />
        <UTooltip v-if="trip.bannerImage" :text="$t('ACTION_REMOVE_COVER')">
            <UButton
                color="neutral"
                variant="outline"
                square
                class="size-10 p-2"
                icon="i-material-symbols-light-delete-outline-rounded"
                :aria-label="$t('ACTION_REMOVE_COVER')"
                :disabled="isRemoving || isProcessing"
                @click="confirmRemove"
            />
        </UTooltip>
    </div>
</template>

<script setup lang="ts">
import { deleteField } from 'firebase/firestore';

const props = defineProps<{ trip: Trip }>();

const { t } = useI18n();
const userTripsStore = useUserTripsStore();
const { errorToast } = useErrorToast();
const confirm = useConfirmDialog();

// `onTripUpdated` adds the thumbnails to a new cover. If it was removed before
// that, they would bring back a broken one. Gives up if they never come.
const uploadedFileName = ref<string>();
const isProcessing = computed(
    () =>
        props.trip.bannerImage?.fileName === uploadedFileName.value &&
        !!uploadedFileName.value &&
        !props.trip.bannerImage?.thumbnails,
);
let timer: ReturnType<typeof setTimeout> | undefined;
onBeforeUnmount(() => clearTimeout(timer));

const onUpload = ({
    downloadUrl,
    fileName,
}: {
    downloadUrl: string;
    fileName: string;
}) => {
    uploadedFileName.value = fileName;
    clearTimeout(timer);
    timer = setTimeout(() => (uploadedFileName.value = undefined), 30_000);
    userTripsStore.updateTrip({
        id: props.trip.id,
        tripData: { bannerImage: { url: downloadUrl, fileName } },
    });
    analyticsUtils.log(constants.ANALYTICS_EVENTS.UPLOAD_TRIP_BANNER_IMAGE, {
        trip_id: props.trip.id,
    });
};

const isRemoving = ref(false);
const remove = async () => {
    isRemoving.value = true;
    try {
        // `onTripUpdated` deletes the files
        await userTripsStore.updateTrip({
            id: props.trip.id,
            tripData: { bannerImage: deleteField() as unknown as undefined },
        });
    } catch (error) {
        errorToast(t('ERROR_SAVE_GEAR'), error);
    } finally {
        isRemoving.value = false;
    }
};
const confirmRemove = () =>
    confirm.require({
        header: t('ACTION_REMOVE_COVER'),
        message: t('MESSAGE_CONFIRM_REMOVE_PHOTO'),
        icon: 'i-material-symbols-light-warning-outline-rounded',
        acceptColor: 'error',
        acceptVariant: 'outline',
        acceptLabel: t('ACTION_REMOVE_COVER'),
        rejectLabel: t('ACTION_CANCEL'),
        accept: remove,
    });
</script>
