<template>
    <section class="bg-surface-card rounded-xl p-5">
        <h2 class="text-lg font-semibold text-color mt-0 mb-4">{{ title }}</h2>
        <slot />
    </section>
</template>

<script setup lang="ts">
defineProps<{ title: string }>();
</script>
