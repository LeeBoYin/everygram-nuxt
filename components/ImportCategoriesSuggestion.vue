<!-- Only a suggestion, importing works without it -->
<template>
    <ImportStepBlock
        :title="$t('INFO_IMPORT_LIGHTERPACK_CATEGORIES')"
        :description="description"
        :step="step"
    >
        <UButton
            to="/gear-categories"
            color="primary"
            variant="soft"
            size="lg"
            icon="i-material-symbols-light-folder-managed-outline-rounded"
            class="shrink-0"
            :label="$t('PAGE_GEAR_CATEGORIES')"
        />
    </ImportStepBlock>
</template>

<script setup lang="ts">
defineProps<{
    description: string;
    step?: number;
}>();
</script>
