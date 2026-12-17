<template>
    <div
        :class="[
            'image-upload-box rounded-lg text-color-lighter bg-surface-subtle/50 flex items-center justify-center cursor-pointer relative transition-colors',
            {
                'border-dashed border border-surface-border-strong':
                    !displayImageUrl,
                'border-solid border border-surface-border': displayImageUrl,
                'opacity-80': isHovering,
            },
        ]"
        :style="{
            width: width && `${width}px`,
            height: height && `${height}px`,
            aspectRatio,
            backgroundImage: displayImageUrl
                ? `url(${displayImageUrl})`
                : 'none',
        }"
        @dragover.prevent="onDragOver"
        @dragleave.prevent="onDragLeave"
        @drop.prevent="
            (event) => {
                !isLoading && onDrop(event);
            }
        "
        @click="
            () => {
                !isLoading && openFilePicker();
            }
        "
    >
        <div v-if="!displayImageUrl">
            <UIcon
                name="i-material-symbols-light-photo-camera-outline-rounded"
                class="size-7"
            />
        </div>
        <div
            v-else-if="!isLoading && selectedFile"
            class="absolute top-1 right-1 p-1 rounded-md bg-surface-card/85 text-color-light hover:text-color cursor-pointer"
            @click.stop="
                () => {
                    !isLoading && onRemoveFile();
                }
            "
        >
            <UIcon
                name="i-material-symbols-light-close-rounded"
                class="size-4"
            />
        </div>
        <input
            type="file"
            accept="image/*"
            @change="onFileChange"
            ref="fileInput"
            style="display: none"
        />
    </div>
</template>

<script setup lang="ts">
const props = defineProps<{
    width?: number;
    height?: number;
    aspectRatio?: number;
    imageUrl?: string;
    isLoading?: boolean;
    compressorOptions?: PhotoCompressorOptions;
}>();
const emit = defineEmits<{
    'file-compressed': [file: Blob];
    'file-removed': [];
}>();
const {
    fileInput,
    selectedFile,
    selectedFilePath,
    openFilePicker,
    onFileChange,
    onRemoveFile,
    onDragOver,
    onDragLeave,
    onDrop,
    isHovering,
} = useImageUpload({
    ...props.compressorOptions,
    onFileCompressed: (file) => {
        emit('file-compressed', file);
    },
    onFileRemoved: () => {
        emit('file-removed');
    },
});

const displayImageUrl = computed(
    () => selectedFilePath.value || props.imageUrl,
);
</script>

<style scoped lang="scss">
.image-upload-box {
    background-position: center;
    background-size: cover;
    &:hover {
        opacity: 0.8;
    }
}
</style>
