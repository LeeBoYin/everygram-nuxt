<!-- The whole area opens the file picker and takes a dropped file -->
<template>
    <div class="w-full">
        <div
            :class="[
                'file-upload-drop-zone flex flex-col gap-2 items-center justify-center text-center text-color-light cursor-pointer w-full h-44 border border-dashed border-surface-border-strong bg-surface-card hover:bg-eg-brown-50 dark:hover:bg-surface-hover transition-colors rounded-xl p-8 outline-primary/25 focus-visible:outline-3',
                {
                    'bg-eg-brown-50 border-eg-brown-400 dark:bg-surface-hover dark:border-[#c4b299]':
                        isHovering,
                },
            ]"
            role="button"
            tabindex="0"
            @dragover.prevent="onDragOver"
            @dragleave.prevent="onDragLeave"
            @drop.prevent="onDrop"
            @click="openFilePicker"
            @keydown.enter.prevent="openFilePicker"
            @keydown.space.prevent="openFilePicker"
        >
            <UIcon
                name="i-material-symbols-light-upload-rounded"
                class="size-8"
            />
            <slot />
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
defineProps<{
    accept?: string;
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
