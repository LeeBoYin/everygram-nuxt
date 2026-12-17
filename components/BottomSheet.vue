<template>
    <UDrawer
        :open="isOpen"
        direction="bottom"
        :ui="{ content: 'p-4 rounded-t-lg' }"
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
