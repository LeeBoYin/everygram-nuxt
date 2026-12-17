<template>
    <UTooltip
        :text="$t('INFO_GEAR_USED_COUNT', { count }, count)"
        :content="{ side: 'bottom' }"
    >
        <div class="gear-used-count-info inline-flex items-center gap-1">
            <span class="gear-used-count-info__icon material-symbols-outlined"
                >landscape</span
            >
            <span>{{ count }}</span>
        </div>
    </UTooltip>
</template>

<script lang="ts" setup>
defineProps<{
    count: number;
}>();
</script>

<style lang="scss">
.gear-used-count-info {
    &__icon {
        font-size: 1.5em;
    }
}
</style>
