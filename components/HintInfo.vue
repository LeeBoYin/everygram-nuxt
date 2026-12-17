<template>
    <div
        :class="[
            'flex gap-2 items-start text-color-light',
            {
                'text-xs': props.size === 'xs',
                'text-sm': props.size === 'sm',
                'text-base': props.size === 'md' || !props.size,
            },
        ]"
    >
        <UIcon
            name="i-material-symbols-light-info-outline-rounded"
            class="size-5 shrink-0 mt-0.5 text-color-lighter"
        />
        <p class="leading-relaxed">
            {{ props.description }}
        </p>
    </div>
</template>

<script setup lang="ts">
const props = defineProps<{
    description?: string;
    size?: 'xs' | 'sm' | 'md';
}>();
</script>
