<template>
    <span
        :class="[
            'gear-weight-tag inline-flex items-center tabular-nums font-medium rounded-md px-2.5 py-0.5',
            'bg-eg-brown-100 text-eg-brown-700 border border-eg-brown-200/90',
            size ? `text-${size}` : 'text-sm',
        ]"
    >
        {{ formattedWeight }}
    </span>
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
