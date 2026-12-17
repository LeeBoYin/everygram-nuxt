<template>
    <UTooltip
        :text="gear.archiveNote || ''"
        :disabled="!gear.archiveNote"
        :content="{ side: 'bottom' }"
    >
        <UBadge
            color="neutral"
            variant="soft"
            :class="['archived-gear-tag font-normal', size && `text-${size}`]"
        >
            {{
                !gear.archiveReason ||
                gear.archiveReason === constants.GEAR_ARCHIVE_REASONS.OTHER
                    ? $t('INFO_GEAR_ARCHIVED')
                    : $t(
                          `LABEL_ARCHIVE_REASON_${gear.archiveReason?.toUpperCase()}`,
                      )
            }}
        </UBadge>
    </UTooltip>
</template>

<script setup lang="ts">
defineProps<{
    gear: Gear;
    size?: 'xs' | 'sm' | 'base';
}>();
</script>

<style lang="scss">
.archived-gear-tag {
    background-color: var(--surface-200);
    color: var(--text-color-light);
}
</style>
