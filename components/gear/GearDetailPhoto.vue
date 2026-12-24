<!--
    Large photo of a gear. Without one, tapping the placeholder chooses a file.
    An existing photo can only be replaced or removed while editing, or with the
    buttons that show on hover (`editable`).
-->
<template>
    <div
        :class="[
            'gear-detail-photo relative overflow-hidden rounded-xl bg-surface-subtle',
            // small, as most of the gear would be out of view otherwise
            imageUrl ? 'w-full max-w-md' : 'w-44',
            { 'opacity-70': isHovering },
        ]"
        @dragover.prevent="canSelect && onDragOver()"
        @dragleave.prevent="onDragLeave"
        @drop.prevent="canSelect && onDrop($event)"
    >
        <template v-if="imageUrl">
            <img
                :src="imageUrl"
                :alt="gear.name"
                class="block w-full aspect-square object-cover"
            />
            <div
                v-if="isEditing || editable"
                :class="{ 'gear-detail-photo__actions': !isEditing }"
                class="absolute inset-x-0 bottom-0 flex justify-end gap-2 p-3"
            >
                <UButton
                    color="neutral"
                    variant="outline"
                    icon="i-material-symbols-light-photo-camera-outline-rounded"
                    :label="$t('ACTION_CHANGE_PHOTO')"
                    :disabled="isLoading"
                    @click="openFilePicker"
                />
                <UButton
                    color="neutral"
                    variant="outline"
                    square
                    icon="i-material-symbols-light-delete-outline-rounded"
                    :aria-label="$t('ACTION_REMOVE_PHOTO')"
                    :disabled="isLoading"
                    @click="isEditing ? remove() : confirmRemove()"
                />
            </div>
        </template>
        <button
            v-else
            type="button"
            class="flex flex-col items-center justify-center gap-2 w-full aspect-square rounded-xl border border-dashed border-surface-border-strong text-color-light hover:text-color transition-colors cursor-pointer"
            :disabled="isLoading"
            @click="openFilePicker"
        >
            <UIcon
                :name="getCategoryIconName(categoryIcon)"
                class="size-14 text-color-lightest"
            />
            <span class="text-sm">{{ $t('ACTION_SELECT_PHOTO') }}</span>
        </button>
        <div
            v-if="isBusy"
            class="absolute inset-0 flex items-center justify-center bg-surface-ground/60"
        >
            <UIcon
                name="i-material-symbols-light-progress-activity"
                class="size-10 animate-spin text-color-light"
            />
        </div>
        <input
            ref="fileInput"
            type="file"
            accept="image/*"
            class="hidden"
            @change="onFileChange"
        />
    </div>
</template>

<script setup lang="ts">
const props = defineProps<{
    gear: Gear;
    isEditing: boolean;
    /** Can be changed without editing the gear. It is saved right away. */
    editable?: boolean;
    /** The gear is being saved */
    isLoading: boolean;
    isRemoved: boolean;
}>();

const emit = defineEmits<{
    select: [file: Blob];
    remove: [];
    /** The chosen file isn't ready yet: `select` comes later */
    compressing: [isCompressing: boolean];
}>();

const {
    fileInput,
    selectedFilePath,
    openFilePicker,
    onFileChange,
    onRemoveFile,
    onDragOver,
    onDragLeave,
    onDrop,
    isHovering,
    isCompressing,
} = useImageUpload({
    width: constants.LIMIT.gearPhotoWidth,
    height: constants.LIMIT.gearPhotoHeight,
    resize: 'cover',
    onFileCompressed: (file) => emit('select', file),
});
watch(isCompressing, (value) => emit('compressing', value));
const remove = () => {
    onRemoveFile();
    emit('remove');
};

// saved right away, and the file is deleted with it
const { t } = useI18n();
const confirm = useConfirmDialog();
const confirmRemove = () =>
    confirm.require({
        header: t('ACTION_REMOVE_PHOTO'),
        message: t('MESSAGE_CONFIRM_REMOVE_PHOTO'),
        icon: 'i-material-symbols-light-warning-outline-rounded',
        acceptColor: 'error',
        acceptVariant: 'outline',
        acceptLabel: t('ACTION_REMOVE_PHOTO'),
        rejectLabel: t('ACTION_CANCEL'),
        accept: remove,
    });

const savedUrl = computed(() => dataUtils.getGearPhotoUrl(props.gear));
const imageUrl = computed(
    () => selectedFilePath.value || (props.isRemoved ? '' : savedUrl.value),
);
const canSelect = computed(
    () =>
        !props.isLoading &&
        (props.isEditing || props.editable || !imageUrl.value),
);
const isBusy = computed(
    () => isCompressing.value || (props.isLoading && !!selectedFilePath.value),
);
const categoryIcon = computed(
    () =>
        (
            constants.GEAR_CATEGORIES[props.gear.category] ??
            constants.GEAR_CATEGORIES.others
        ).icon,
);
</script>

<style lang="scss" scoped>
@media (hover: hover) {
    .gear-detail-photo:not(:hover, :focus-within) .gear-detail-photo__actions {
        opacity: 0;
    }

    .gear-detail-photo__actions {
        transition: opacity 150ms ease;
    }
}
</style>
