<template>
    <UDrawer
        :open="isOpen"
        direction="bottom"
        :handle="false"
        :ui="{ content: 'px-3 py-3 rounded-t-2xl' }"
        @update:open="(value: boolean) => !value && $emit('close')"
    >
        <template #content>
            <slot />
        </template>
    </UDrawer>
</template>

<script setup lang="ts">
defineProps<{
    isOpen: boolean;
}>();

defineEmits<{
    close: [];
}>();
</script>
