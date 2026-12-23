<template>
    <UModal
        :open="isOpenGearCardDialog"
        :ui="{
            content: 'gear-card-dialog sm:max-w-[40rem] p-0 overflow-hidden',
        }"
        @update:open="(value: boolean) => !value && closeGearCardDialog()"
    >
        <template v-if="isOpenGearCardDialog && displayingGear" #content>
            <div
                class="flex flex-col rounded-xl overflow-auto bg-surface-overlay"
            >
                <!-- placeholder when no photo, or skeleton while loading -->
                <div
                    v-if="!displayImageUrl"
                    class="w-full aspect-[2/1] bg-surface-subtle flex items-center justify-center text-color-lightest"
                >
                    <UIcon
                        :name="
                            getCategoryIconName(
                                (
                                    constants.GEAR_CATEGORIES[
                                        displayingGear.category
                                    ] ?? constants.GEAR_CATEGORIES.others
                                ).icon,
                            )
                        "
                        class="size-14"
                    />
                </div>
                <div v-else-if="!isImgLoaded" class="gear-card-dialog__loading">
                    <USkeleton
                        class="w-full h-full animate-eg-skeleton bg-surface-subtle"
                    />
                </div>
                <img
                    v-if="displayImageUrl"
                    :src="displayImageUrl"
                    :alt="displayingGear.name"
                    :class="{
                        'w-full': isImgLoaded,
                        'max-w-0': !isImgLoaded,
                    }"
                    @load="isImgLoaded = true"
                />
                <div
                    :class="[
                        'p-5 sticky bottom-0 bg-surface-overlay border-t border-surface-border',
                        'flex flex-col gap-3',
                    ]"
                >
                    <!-- gear name and brand -->
                    <GearNameWithBrand
                        :gear="displayingGear"
                        :size="isLargeScreen ? 'lg' : 'md'"
                    />
                    <!-- private note -->
                    <div
                        v-if="
                            displayingGear.privateNote &&
                            user &&
                            displayingGear.role[user.uid] ===
                                constants.ROLES.OWNER
                        "
                        class="flex items-start gap-1.5 text-color-light text-sm"
                    >
                        <UIcon
                            name="i-material-symbols-light-lock-outline"
                            class="size-4 mt-0.5 shrink-0 text-color-lighter"
                            :aria-label="$t('LABEL_PRIVATE_NOTE')"
                        />
                        <span>{{ displayingGear.privateNote }}</span>
                    </div>
                </div>
            </div>
        </template>
    </UModal>
</template>

<script lang="ts" setup>
const { isLargeScreen } = useDeviceMeta();
const { displayingGear, isOpenGearCardDialog, closeGearCardDialog } =
    useGearCardDialog();
const isImgLoaded = ref(false);
const displayImageUrl = computed(() =>
    displayingGear.value ? dataUtils.getGearPhotoUrl(displayingGear.value) : '',
);
const userStore = useUserStore();
const { user } = storeToRefs(userStore);

// reset image loading state when dialog is closed
watch(isOpenGearCardDialog, (newValue) => {
    if (!newValue) {
        isImgLoaded.value = false;
    }
});
</script>

<style lang="scss">
.gear-card-dialog {
    &__loading {
        width: 100%;
        aspect-ratio: 1;
    }
}
</style>
