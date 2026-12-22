<template>
    <div class="w-full bg-primary dark:bg-eg-brown-700 text-white">
        <!-- same side padding and width as the page content below -->
        <div style="padding: 0 var(--page-container-padding)">
            <div
                class="max-w-3xl mx-auto py-2 grid grid-cols-[1fr_minmax(0,auto)_1fr] items-center gap-2 text-sm"
                style="min-height: var(--app-header-height)"
            >
                <NuxtLink
                    :to="`/trip/${tripId}`"
                    :aria-label="$t('ACTION_BACK_TO_EDIT')"
                    class="justify-self-start inline-flex items-center gap-1 h-9 pr-2 text-xs font-semibold text-white hover:text-white/75 transition"
                >
                    <!-- negative margin trims the icon's built-in whitespace -->
                    <UIcon
                        name="i-material-symbols-light-arrow-back-rounded"
                        class="size-6 -ml-[5px]"
                    />
                    <span class="hidden sm:inline">
                        {{ $t('ACTION_BACK_TO_EDIT') }}
                    </span>
                </NuxtLink>
                <div class="flex items-center gap-2 min-w-0">
                    <span
                        class="inline-flex items-center justify-center size-6 rounded-full bg-white/15 shrink-0"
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
                <button
                    type="button"
                    class="justify-self-end inline-flex items-center justify-center gap-1.5 h-9 min-w-9 px-2.5 rounded-lg bg-white/15 hover:bg-white/25 transition text-xs font-medium text-white cursor-pointer"
                    :aria-label="$t('ACTION_COPY_LINK')"
                    @click="onCopyLink"
                >
                    <UIcon :name="copyIcon" class="size-4" />
                    <span class="hidden sm:inline">
                        {{
                            copied
                                ? $t('FEEDBACK_LINK_COPIED')
                                : $t('ACTION_COPY_LINK')
                        }}
                    </span>
                </button>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
const props = defineProps<{
    tripId: string;
}>();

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
    analyticsUtils.log(constants.ANALYTICS_EVENTS.COPY_SHARE_TRIP_LINK, {
        trip_id: props.tripId,
    });
};
</script>
