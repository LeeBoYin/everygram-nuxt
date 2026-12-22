<template>
    <div class="flex flex-col gap-4 w-full">
        <div
            :class="[
                'file-upload-drop-zone flex flex-col gap-5 items-center justify-center text-center text-color-light cursor-pointer w-full h-44 border border-dashed border-surface-border-strong bg-surface-card hover:bg-eg-brown-50 dark:hover:bg-surface-hover transition-colors rounded-xl p-8',
                { 'bg-eg-brown-50 border-eg-brown-400 dark:bg-surface-hover dark:border-[#c4b299]': isHovering },
            ]"
            @dragover.prevent="onDragOver"
            @dragleave.prevent="onDragLeave"
            @drop.prevent="
                (event) => {
                    !isLoading && onDrop(event);
                }
            "
            @click="
                () => {
                    !props.isLoading && openFilePicker();
                }
            "
        >
            <span class="text-base">
                {{ description || $t('INFO_DROP_FILE_HERE') }}
            </span>
            <UButton
                :label="buttonLabel || $t('ACTION_UPLOAD_FILE')"
                color="neutral"
                variant="outline"
                icon="i-material-symbols-light-upload-rounded"
                :loading="isLoading"
                :disabled="isLoading"
            />
        </div>
        <input
            type="file"
            :accept="accept"
            @change="onFileChange"
            ref="fileInput"
            style="display: none"
        />
    </div>
</template>

<script setup lang="ts">
const props = defineProps<{
    description?: string;
    buttonLabel?: string;
    accept?: string;
    isLoading?: boolean;
}>();
const emit = defineEmits<{
    'file-selected': [file: File];
}>();
const {
    isHovering,
    onDragOver,
    onDragLeave,
    onDrop,
    fileInput,
    openFilePicker,
    onFileChange,
} = useLocalFileUpload({
    onFileSelected: ({ file }) => {
        emit('file-selected', file);
    },
});
</script>
