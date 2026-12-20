<template>
    <UTooltip
        :text="$t('INFO_GEAR_USED_COUNT', { count }, count)"
        :content="{ side: 'bottom' }"
    >
        <div class="gear-used-count-info inline-flex items-center gap-1">
            <UIcon
                name="i-material-symbols-light-landscape-outline-rounded"
                class="size-6 text-color-lighter"
            />
            <span>{{ count }}</span>
        </div>
    </UTooltip>
</template>

<script lang="ts" setup>
defineProps<{
    count: number;
}>();
</script>
