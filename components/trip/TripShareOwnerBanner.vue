<template>
    <div class="w-full bg-primary dark:bg-eg-brown-700 text-white">
        <!-- same side padding and width as the page content below -->
        <div style="padding: 0 var(--page-container-padding)">
            <div
                class="max-w-3xl mx-auto py-1.5 grid grid-cols-[1fr_minmax(0,auto)_1fr] items-center gap-2 text-sm"
                style="min-height: var(--app-header-height)"
            >
                <!-- same button sizes as the other app headers -->
                <div class="justify-self-start inline-flex">
                    <!-- negative margins line the arrow up with the content -->
                    <UButton
                        class="sm:hidden -ml-[15px]"
                        :class="buttonClass"
                        color="neutral"
                        variant="ghost"
                        size="lg"
                        square
                        :aria-label="backLabel"
                        icon="i-material-symbols-light-arrow-back-rounded"
                        @click="goBack"
                    />
                    <UButton
                        class="hidden sm:inline-flex -ml-[19px]"
                        :class="buttonClass"
                        color="neutral"
                        variant="ghost"
                        :label="backLabel"
                        icon="i-material-symbols-light-arrow-back-rounded"
                        @click="goBack"
                    />
                </div>
                <div class="flex items-center gap-2 min-w-0">
                    <span
                        class="hidden sm:inline-flex items-center justify-center size-6 rounded-full bg-white/15 shrink-0"
                    >
                        <UIcon
                            name="i-material-symbols-light-visibility-outline-rounded"
                            class="size-4"
                        />
                    </span>
                    <span class="font-medium truncate">
                        {{ $t('INFO_VIEWING_PUBLIC_PAGE') }}
                    </span>
                </div>
                <div class="justify-self-end inline-flex">
                    <UButton
                        class="sm:hidden -mr-3 justify-end pr-1.5"
                        :class="buttonClass"
                        color="neutral"
                        variant="ghost"
                        size="lg"
                        square
                        :aria-label="$t('ACTION_COPY_LINK')"
                        :icon="copyIcon"
                        @click="onCopyLink"
                    />
                    <UButton
                        class="hidden sm:inline-flex bg-white/15"
                        :class="buttonClass"
                        color="neutral"
                        variant="ghost"
                        :icon="copyIcon"
                        :label="
                            copied
                                ? $t('FEEDBACK_LINK_COPIED')
                                : $t('ACTION_COPY_LINK')
                        "
                        @click="onCopyLink"
                    />
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
const props = defineProps<{
    tripId: string;
}>();

const { t } = useI18n();
const editPath = computed(() => `/trip/${props.tripId}`);
const { previousPath, goBack } = useBack(() => editPath.value);
const backLabel = computed(() =>
    previousPath.value && previousPath.value !== editPath.value
        ? t('ACTION_BACK')
        : t('ACTION_BACK_TO_EDIT'),
);

// white-on-brand version of the ghost button
const buttonClass =
    'text-white hover:text-white hover:bg-white/15 active:bg-white/25 dark:hover:bg-white/15 dark:active:bg-white/25';

const copied = ref(false);
const copyIcon = computed(() =>
    copied.value
        ? 'i-material-symbols-light-check-rounded'
        : 'i-material-symbols-light-content-copy-outline-rounded',
);

const onCopyLink = () => {
    if (!import.meta.client) return;
    const shareLink = `${window.location.origin}/trip-share/${props.tripId}`;
    utils.copyToClipboard(shareLink);
    copied.value = true;
    setTimeout(() => {
        copied.value = false;
    }, 1500);
    analyticsUtils.log(constants.ANALYTICS_EVENTS.COPY_SHARE_TRIP_LINK);
};
</script>
