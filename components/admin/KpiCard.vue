<template>
    <div class="bg-surface-card rounded-xl p-5">
        <div class="text-sm text-color-light">{{ label }}</div>
        <div class="text-2xl font-semibold text-color tabular-nums mt-2">
            {{ value }}
        </div>
        <div v-if="detail" class="text-sm text-color mt-2 tabular-nums">
            {{ detail }}
        </div>
        <div v-if="change" class="text-sm text-color-light mt-2 tabular-nums">
            {{ changeLabel }} {{ change }}
        </div>
    </div>
</template>

<script setup lang="ts">
withDefaults(
    defineProps<{
        label: string;
        value: string;
        detail?: string;
        change?: string;
        changeLabel?: string;
    }>(),
    { detail: undefined, change: undefined, changeLabel: '比上月' },
);
</script>
