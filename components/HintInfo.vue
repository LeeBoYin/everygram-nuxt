<template>
    <div
        :class="[
            'flex items-start text-color-light',
            props.size === 'xs' ? 'gap-1' : 'gap-2',
            {
                'text-xs': props.size === 'xs',
                'text-sm': props.size === 'sm',
                'text-base': props.size === 'md' || !props.size,
            },
        ]"
    >
        <UIcon
            name="i-material-symbols-light-info-outline-rounded"
            :class="[
                'shrink-0 mt-0.5 text-color-lighter',
                props.size === 'xs' ? 'size-4' : 'size-6',
            ]"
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
