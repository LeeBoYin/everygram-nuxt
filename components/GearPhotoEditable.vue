<template>
    <div
        :class="[
            'gear-photo flex items-center justify-center rounded-lg overflow-hidden relative cursor-pointer',
            {
                'gear-photo--empty bg-surface-subtle text-color-lightest border border-surface-border hover:border-dashed hover:border-surface-border-strong':
                    !displayImageUrl,
                'opacity-50': isHovering || isCompressing || isLoading,
                // show dashed border when hovering on empty gear photo
                'border-dashed border-surface-border-strong':
                    isHovering && !displayImageUrl,
                'w-12 h-12': !size || size === 'xs',
                'w-16 h-16': size === 'sm',
                'w-24 h-24': size === 'md',
            },
        ]"
    >
        <img
            v-if="displayImageUrl"
            :src="displayImageUrl"
            :alt="gear.name"
            class="gear-photo__img"
            loading="lazy"
        />
        <UIcon
            v-else
            :name="getCategoryIconName(gearCategoryIcon)"
            class="size-7"
        />
        <!-- invisible image uploader -->
        <div
            class="gear-photo__image-uploader absolute top-0 left-0 right-0 bottom-0"
            @dragover.prevent="onDragOver"
            @dragleave.prevent="onDragLeave"
            @drop.prevent="onDrop"
            @click="openFilePicker()"
        >
            <input
                type="file"
                accept="image/*"
                @change="onFileChange"
                ref="fileInput"
                style="display: none"
            />
        </div>
    </div>
</template>

<script setup lang="ts">
const props = defineProps<{
    gear: Gear;
    size?: 'xs' | 'sm' | 'md';
}>();
const isLoading = ref(false);
const userGearsStore = useUserGearsStore();
const { uploadFile } = useStorage();
const { errorToast } = useErrorToast();
const {
    fileInput,
    selectedFilePath,
    openFilePicker,
    onFileChange,
    onDragOver,
    onDragLeave,
    onDrop,
    isHovering,
    isCompressing,
} = useImageUpload({
    width: constants.LIMIT.gearPhotoWidth,
    height: constants.LIMIT.gearPhotoHeight,
    resize: 'cover',
    onFileCompressed: async (file) => {
        // upload image right after compression
        try {
            isLoading.value = true;
            const result = await uploadFile({
                path: `${constants.STORAGE_PATH.GEAR}/${props.gear.id}`,
                file,
            });
            if (result) {
                await userGearsStore.updateGear({
                    id: props.gear.id,
                    gearData: {
                        photo: {
                            url: result.downloadUrl,
                            fileName: result.fileName,
                        },
                    },
                });
            }
        } catch (error) {
            errorToast('Failed to upload gear photo', error);
        } finally {
            isLoading.value = false;
        }
    },
});
const gearCategoryIcon = computed(
    () =>
        (
            constants.GEAR_CATEGORIES[props.gear.category] ??
            constants.GEAR_CATEGORIES.others
        ).icon,
);
const displayImageUrl = computed(() => {
    if (selectedFilePath.value) {
        return selectedFilePath.value;
    }
    const thumbnailSize = props.size === 'md' ? 'sm' : 'xs';
    return dataUtils.getGearPhotoUrl(props.gear, thumbnailSize);
});
</script>

<style scoped lang="scss">
.gear-photo {
    &__img {
        width: 100%;
        height: 100%;
        object-fit: cover;
    }

    // not support image uploader on mobile devices
    @media not (hover: hover) {
        border: none !important;
        cursor: default !important;
        opacity: 1 !important;
        &__image-uploader {
            display: none !important;
        }
    }
}
</style>
