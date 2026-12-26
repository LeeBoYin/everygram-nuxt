<template>
    <UDrawer
        class="eg-bottom-sheet"
        :open="isOpen"
        direction="bottom"
        :handle="false"
        :dismissible="dismissible"
        :ui="{
            content:
                'px-5 pt-4 pb-[max(calc(env(safe-area-inset-bottom,0px)+1rem),1.5rem)] rounded-t-3xl max-h-[calc(var(--visual-viewport-height,100dvh)-2rem)]',
        }"
        @update:open="(value: boolean) => !value && $emit('close')"
    >
        <template #content>
            <slot />
        </template>
    </UDrawer>
</template>

<script setup lang="ts">
withDefaults(
    defineProps<{
        isOpen: boolean;
        /** `false` while what it does must not be left */
        dismissible?: boolean;
    }>(),
    { dismissible: true },
);

defineEmits<{
    close: [];
}>();
</script>

<style>
/* A closed or unmounted sheet must not unlock another open drawer. */
html:has(.eg-bottom-sheet[data-state='open']),
body:has(.eg-bottom-sheet[data-state='open']) {
    overscroll-behavior-y: none;
}
</style>
