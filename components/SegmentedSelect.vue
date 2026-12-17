<template>
    <div
        :class="[
            stretch ? 'grid' : 'inline-flex',
            'rounded-md overflow-hidden border border-surface-border',
        ]"
        :style="
            stretch
                ? {
                      gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`,
                  }
                : undefined
        "
        role="group"
    >
        <UButton
            v-for="option in options"
            :key="String(option.value)"
            type="button"
            :label="option.label"
            :color="modelValue === option.value ? 'primary' : 'neutral'"
            :variant="modelValue === option.value ? 'solid' : 'ghost'"
            class="rounded-none justify-center"
            @click="$emit('update:modelValue', option.value)"
        />
    </div>
</template>

<script setup lang="ts" generic="T extends string | number">
defineProps<{
    modelValue: T | undefined;
    options: { label: string; value: T }[];
    stretch?: boolean;
}>();

defineEmits<{
    'update:modelValue': [value: T];
}>();
</script>
