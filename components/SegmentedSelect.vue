<template>
    <div
        :class="[
            stretch ? 'grid' : 'inline-flex',
            'items-center p-0.5 rounded-lg bg-surface-subtle border border-surface-border',
        ]"
        :style="
            stretch
                ? {
                      gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`,
                  }
                : undefined
        "
        role="tablist"
    >
        <button
            v-for="option in options"
            :key="String(option.value)"
            type="button"
            role="tab"
            :aria-selected="modelValue === option.value"
            :class="[
                'inline-flex items-center justify-center gap-1.5 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap',
                sizeClasses,
                modelValue === option.value
                    ? 'bg-surface-card text-color'
                    : 'text-color-light hover:text-color',
            ]"
            @click="$emit('update:modelValue', option.value)"
        >
            <UIcon
                v-if="option.icon"
                :name="option.icon"
                class="size-4 shrink-0"
            />
            <span>{{ option.label }}</span>
        </button>
    </div>
</template>

<script setup lang="ts" generic="T extends string | number">
const props = defineProps<{
    modelValue: T | undefined;
    options: { label: string; value: T; icon?: string }[];
    stretch?: boolean;
    size?: 'xs' | 'sm' | 'md' | 'lg';
    compactMobile?: boolean;
}>();

defineEmits<{
    'update:modelValue': [value: T];
}>();

const sizeClasses = computed(() => {
    if (props.compactMobile) {
        return 'h-7 px-2.5 text-xs lg:h-9 lg:px-3.5 lg:text-sm';
    }
    switch (props.size) {
        case 'xs':
            return 'h-7 px-2.5 text-xs';
        case 'sm':
            return 'h-8 px-3 text-xs';
        case 'lg':
            return 'h-10 px-4 text-base';
        default:
            return 'h-9 px-3.5 text-sm';
    }
});
</script>
