<template>
    <div
        :class="[
            'flex gap-2 items-start text-color-light',
            {
                'text-xs': props.size === 'xs',
                'text-sm': props.size === 'sm',
                'text-md': props.size === 'md' || !props.size,
            },
        ]"
    >
        <span
            :class="[
                'pi pi-info-circle leading-tight',
                {
                    'leading-normal': props.size === 'md' || !props.size,
                },
            ]"
        ></span>
        <p class="leading-normal">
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
