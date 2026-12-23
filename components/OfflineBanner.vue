<template>
    <StatusChip
        :open="isOffline && !navigatedWhileOffline"
        icon="i-material-symbols-light-wifi-off-rounded"
        icon-class="text-[var(--ui-error)]"
    >
        {{ $t('INFO_OFFLINE_BANNER') }}
    </StatusChip>
</template>

<script setup lang="ts">
const { isOffline, navigatedWhileOffline } = useNetworkStatus();
</script>
