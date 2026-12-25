<template>
    <!-- the other messages are at the same place -->
    <StatusChip
        :open="isPromptOpen && !isStatusOpen && !isOffline"
        icon="i-material-symbols-light-refresh-rounded"
        size="lg"
        :action-label="$t('ACTION_UPDATE_APP')"
        @action="applyUpdate"
    >
        {{ $t('INFO_UPDATE_READY') }}
    </StatusChip>
</template>

<script setup lang="ts">
const { isPromptOpen, applyUpdate } = useAppUpdate();
const { isOpen: isStatusOpen } = useStatusChip();
const { isOffline } = useNetworkStatus();
</script>
