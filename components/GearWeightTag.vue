<template>
    <span
        :class="[
            'gear-weight-tag inline-flex items-center tabular-nums font-medium rounded-md px-1.5 py-0.5',
            'bg-eg-brown-100 text-eg-brown-700 border border-eg-brown-200/90 dark:bg-surface-subtle dark:text-[#c4b299] dark:border-surface-border',
            size === 'responsive'
                ? 'text-xs lg:text-sm'
                : size
                  ? `text-${size}`
                  : 'text-sm',
        ]"
    >
        {{ formattedWeight }}
    </span>
</template>

<script setup lang="ts">
const props = defineProps<{
    weight: number;
    /** `responsive` matches the gear library cards: xs below lg, sm above. */
    size?: 'xs' | 'sm' | 'base' | 'responsive';
}>();
const { formatWeight } = useLangUtils();
const formattedWeight = computed(() =>
    props.weight ? formatWeight(props.weight) : '-- g',
);
</script>
