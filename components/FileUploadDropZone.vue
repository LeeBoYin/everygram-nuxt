<template>
    <div class="flex flex-col gap-4 w-full">
        <div
            :class="[
                'file-upload-drop-zone flex flex-col gap-6 items-center justify-center text-center text-primary cursor-pointer w-full h-40 border-dashed border-primary rounded-md p-8',
                { 'opacity-80': isHovering },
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
            {{ description || $t('INFO_DROP_FILE_HERE') }}
            <UButton
                :label="buttonLabel || $t('ACTION_UPLOAD_FILE')"
                variant="outline"
                class="rounded-full"
                :loading="isLoading"
                :disabled="isLoading"
            >
                <template #leading>
                    <i class="pi pi-upload" />
                </template>
            </UButton>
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
