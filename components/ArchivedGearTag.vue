<template>
    <UTooltip
        :text="gear.archiveNote || ''"
        :disabled="!gear.archiveNote"
        :content="{ side: 'bottom' }"
    >
        <span
            :class="[
                'archived-gear-tag inline-flex items-center rounded-md px-2.5 py-0.5 font-normal',
                'bg-surface-subtle text-color-light border border-surface-border',
                size ? `text-${size}` : 'text-sm',
            ]"
        >
            {{
                !gear.archiveReason ||
                gear.archiveReason === constants.GEAR_ARCHIVE_REASONS.OTHER
                    ? $t('INFO_GEAR_ARCHIVED')
                    : $t(
                          `LABEL_ARCHIVE_REASON_${gear.archiveReason?.toUpperCase()}`,
                      )
            }}
        </span>
    </UTooltip>
</template>

<script setup lang="ts">
defineProps<{
    gear: Gear;
    size?: 'xs' | 'sm' | 'base';
}>();
</script>
