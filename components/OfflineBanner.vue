<template>
    <Transition name="offline-banner">
        <div
            v-if="isOffline && !navigatedWhileOffline"
            role="status"
            aria-live="polite"
            class="fixed top-3 left-1/2 -translate-x-1/2 z-[1300] max-w-[calc(100vw-2rem)]"
        >
            <div
                class="flex items-center gap-2 px-4 py-2 rounded-full bg-surface-900 text-surface-0 dark:bg-surface-card dark:text-color border border-surface-border shadow-lg text-sm whitespace-nowrap"
            >
                <UIcon
                    name="i-material-symbols-light-wifi-off-rounded"
                    class="size-4 shrink-0 text-[var(--ui-error)]"
                />
                <span class="truncate">{{ $t('INFO_OFFLINE_BANNER') }}</span>
            </div>
        </div>
    </Transition>
</template>

<script setup lang="ts">
const { isOffline, navigatedWhileOffline } = useNetworkStatus();
</script>

<style scoped>
.offline-banner-enter-active,
.offline-banner-leave-active {
    transition:
        opacity 180ms ease,
        transform 180ms ease;
}
.offline-banner-enter-from,
.offline-banner-leave-to {
    opacity: 0;
    transform: translate(-50%, -8px);
}
</style>
