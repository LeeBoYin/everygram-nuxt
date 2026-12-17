<template>
    <UBadge
        color="neutral"
        variant="soft"
        :class="['gear-weight-tag font-normal', size && `text-${size}`]"
    >
        {{ formattedWeight }}
    </UBadge>
</template>

<script setup lang="ts">
const props = defineProps<{
    weight: number;
    size?: 'xs' | 'sm' | 'base';
}>();
const { formatWeight } = useLangUtils();
const formattedWeight = computed(() =>
    props.weight ? formatWeight(props.weight) : '-- g',
);
</script>

<style lang="scss">
.gear-weight-tag {
    background-color: var(--surface-100);
    color: var(--text-color);
}
</style>
