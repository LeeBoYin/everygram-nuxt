<template>
    <div
        :class="[
            'section-title-bar flex justify-between items-center',
            { 'surface-glass sticky z-10': sticky },
        ]"
    >
        <slot />
    </div>
</template>

<script setup lang="ts">
const props = defineProps<{
    sticky?: boolean;
}>();
</script>

<style lang="scss">
.section-title-bar {
    top: var(--app-header-height);
}
</style>
