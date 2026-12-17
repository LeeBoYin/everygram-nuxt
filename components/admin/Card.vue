<template>
    <section
        class="bg-white border border-surface-200 dark:border-surface-600 rounded-md p-4"
    >
        <h2 class="text-lg mt-0 mb-4">{{ title }}</h2>
        <slot />
    </section>
</template>

<script setup lang="ts">
defineProps<{ title: string }>();
</script>
