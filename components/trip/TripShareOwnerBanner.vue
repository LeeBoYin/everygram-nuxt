<template>
    <div class="w-full bg-primary dark:bg-eg-brown-700 text-white">
        <div
            class="max-w-3xl mx-auto px-4 py-2 flex flex-wrap items-center justify-between gap-2.5 text-sm"
            style="min-height: var(--app-header-height)"
        >
            <div class="flex items-center gap-2 min-w-0">
                <span
                    class="inline-flex items-center justify-center size-6 rounded-full bg-white/15 shrink-0"
                >
                    <UIcon
                        name="i-material-symbols-light-visibility-outline-rounded"
                        class="size-4"
                    />
                </span>
                <div class="flex flex-wrap items-baseline gap-x-2 min-w-0">
                    <span class="font-medium">
                        {{ $t('INFO_VIEWING_PUBLIC_PAGE') }}
                    </span>
                    <span
                        v-if="isStandalone"
                        class="text-xs text-white/75 hidden sm:inline"
                    >
                        {{ $t('INFO_VIEWING_PUBLIC_PAGE_PWA_HINT') }}
                    </span>
                </div>
            </div>
            <div class="flex items-center gap-2 shrink-0">
                <button
                    type="button"
                    class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 transition text-xs font-medium text-white cursor-pointer"
                    @click="onCopyLink"
                >
                    <UIcon :name="copyIcon" class="size-4" />
                    <span>
                        {{
                            copied
                                ? $t('FEEDBACK_LINK_COPIED')
                                : $t('ACTION_COPY_LINK')
                        }}
                    </span>
                </button>
                <NuxtLink
                    v-if="!isStandalone"
                    :to="`/trip/${tripId}`"
                    class="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white text-eg-brown-800 hover:bg-eg-brown-100 transition text-xs font-semibold"
                >
                    <UIcon
                        name="i-material-symbols-light-arrow-back-rounded"
                        class="size-4"
                    />
                    <span>{{ $t('ACTION_BACK_TO_EDIT') }}</span>
                </NuxtLink>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
const props = defineProps<{
    tripId: string;
}>();

const { isStandalone } = usePwaInstall();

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
