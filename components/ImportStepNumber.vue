<template>
    <span
        class="size-6 rounded-full flex items-center justify-center shrink-0 text-sm font-medium tabular-nums bg-eg-brown-400 text-white dark:bg-[#c4b299] dark:text-[#141210]"
    >
        {{ step }}
    </span>
</template>

<script setup lang="ts">
defineProps<{
    step: number;
}>();
</script>
