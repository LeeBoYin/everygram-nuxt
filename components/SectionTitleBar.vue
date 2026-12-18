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
    top: var(--sticky-header-offset, var(--app-header-height));
    transition: top 0.2s cubic-bezier(0, 0, 0.2, 1);
}
</style>
