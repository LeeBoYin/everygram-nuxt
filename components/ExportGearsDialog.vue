<!-- What an export holds, before downloading it: a dialog, on phones a sheet -->
<template>
    <UModal
        v-if="isLargeScreen"
        :open="isOpenExportGearsDialog"
        :title="$t('ACTION_EXPORT_GEARS')"
        :ui="{ content: 'sm:max-w-[26rem]' }"
        @update:open="(value: boolean) => !value && closeExportGearsDialog()"
    >
        <template #body>
            <LazyExportGearsContent v-if="isOpenExportGearsDialog" />
        </template>
    </UModal>
    <BottomSheet
        v-else
        :is-open="isOpenExportGearsDialog"
        @close="closeExportGearsDialog"
    >
        <h2 class="mb-4 text-lg font-semibold text-color">
            {{ $t('ACTION_EXPORT_GEARS') }}
        </h2>
        <LazyExportGearsContent v-if="isOpenExportGearsDialog" />
    </BottomSheet>
</template>

<script setup lang="ts">
const { isOpenExportGearsDialog, closeExportGearsDialog } =
    useExportGearsDialog();
const { isLargeScreen } = useDeviceMeta();
</script>
