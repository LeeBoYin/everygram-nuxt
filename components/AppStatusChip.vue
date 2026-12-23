<!--
    Shows the messages of `useStatusChip`. Once per app, and once in `FormPanel`
    for what is done in there.
-->
<template>
    <StatusChip
        :open="isOpen && isInPanel === inPanel"
        icon="i-material-symbols-light-check-rounded"
        size="lg"
        :in-panel="inPanel"
        :action-label="undo ? $t('ACTION_UNDO') : undefined"
        @action="onUndo"
    >
        {{ message }}
    </StatusChip>
</template>

<script setup lang="ts">
defineProps<{ inPanel?: boolean }>();

const { isOpen, message, undo, isInPanel, hideStatus } = useStatusChip();
const onUndo = () => {
    const run = undo.value;
    hideStatus();
    run?.();
};
</script>
