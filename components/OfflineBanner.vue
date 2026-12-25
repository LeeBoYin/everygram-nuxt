<!-- Tells about the connection, and about edits the server doesn't have yet -->
<template>
    <!-- the messages of `AppStatusChip` are at the same place -->
    <StatusChip
        :open="!isStatusOpen && !navigatedWhileOffline && !!chip"
        :icon="shownChip.icon"
        :icon-class="shownChip.isError ? 'text-[var(--ui-error)]' : undefined"
        :action-label="shownChip.hasAction ? $t('ACTION_VIEW') : undefined"
        @action="open"
    >
        {{ shownChip.text }}
    </StatusChip>
</template>

<script setup lang="ts">
// most edits take less: nothing to tell
const SYNCING_DELAY_MS = 2000;

const { t } = useI18n();
const { user } = storeToRefs(useUserStore());
const { isOffline, navigatedWhileOffline } = useNetworkStatus();
const { isOpen: isStatusOpen } = useStatusChip();
const { open } = usePendingEditsDialog();
const { waitingEdits, failedEdits } = storeToRefs(usePendingEditsStore());

const isSlow = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;
watch(
    () => waitingEdits.value.length > 0,
    (isWaiting) => {
        clearTimeout(timer);
        isSlow.value = false;
        if (!isWaiting) return;
        timer = setTimeout(() => (isSlow.value = true), SYNCING_DELAY_MS);
    },
    { immediate: import.meta.client },
);
onBeforeUnmount(() => clearTimeout(timer));

type Chip = {
    icon: string;
    text: string;
    isError?: boolean;
    hasAction?: boolean;
};
const chip = computed<Chip | undefined>(() => {
    const num = waitingEdits.value.length;
    if (isOffline.value) {
        return {
            icon: 'i-material-symbols-light-wifi-off-rounded',
            isError: true,
            text: num
                ? t('INFO_OFFLINE_PENDING', { num })
                : user.value
                  ? t('INFO_OFFLINE_TRIPS')
                  : t('INFO_OFFLINE_TITLE'),
        };
    }
    if (failedEdits.value.length) {
        return {
            icon: 'i-material-symbols-light-error-outline-rounded',
            isError: true,
            text: t('INFO_FAILED_EDITS', { num: failedEdits.value.length }),
            hasAction: true,
        };
    }
    if (num && isSlow.value) {
        return {
            icon: 'i-material-symbols-light-sync-rounded',
            text: t('INFO_SYNCING_EDITS', { num }),
        };
    }
    return undefined;
});
// kept while the chip fades out
const shownChip = shallowRef<Chip>({ icon: '', text: '' });
watch(
    chip,
    (newChip) => {
        if (newChip) shownChip.value = newChip;
    },
    { immediate: true },
);
</script>
