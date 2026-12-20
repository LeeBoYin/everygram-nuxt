<template>
    <UDrawer
        :open="isOpen"
        direction="bottom"
        :handle="false"
        :ui="{
            content:
                'px-3 pt-3 pb-[max(env(safe-area-inset-bottom,0px),0.75rem)] rounded-t-2xl max-h-[calc(var(--visual-viewport-height,100dvh)-2rem)]',
        }"
        @update:open="(value: boolean) => !value && $emit('close')"
    >
        <template #content>
            <slot />
        </template>
    </UDrawer>
</template>

<script setup lang="ts">
const props = defineProps<{
    isOpen: boolean;
}>();

defineEmits<{
    close: [];
}>();

const setOverscrollLock = (locked: boolean) => {
    if (!import.meta.client) return;
    const value = locked ? 'none' : '';
    document.documentElement.style.overscrollBehaviorY = value;
    document.body.style.overscrollBehaviorY = value;
};

watch(
    () => props.isOpen,
    (open) => {
        setOverscrollLock(open);
    },
    { immediate: true },
);

onBeforeUnmount(() => {
    setOverscrollLock(false);
});
</script>
