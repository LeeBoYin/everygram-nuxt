<template>
    <div
        class="flex flex-col items-center justify-center text-center gap-4 py-20 px-6"
    >
        <div
            class="size-16 rounded-full bg-surface-subtle flex items-center justify-center text-color-lighter"
        >
            <UIcon
                name="i-material-symbols-light-wifi-off-rounded"
                class="size-8"
            />
        </div>
        <div class="flex flex-col gap-1.5 max-w-xs">
            <h2 class="text-lg font-semibold text-color">
                {{ $t('INFO_OFFLINE_TITLE') }}
            </h2>
            <p class="text-sm text-color-light leading-relaxed">
                {{ $t('INFO_OFFLINE_DESC') }}
            </p>
        </div>
        <UButton
            color="neutral"
            variant="outline"
            size="lg"
            icon="i-material-symbols-light-refresh-rounded"
            :label="$t('ACTION_RETRY')"
            @click="retryConnection"
        />
    </div>
</template>

<script setup lang="ts">
const { retryConnection } = useNetworkStatus();
</script>
