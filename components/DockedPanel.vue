<!--
    Drawer on the right of the page, below the app header. It pushes the content
    of the page (`.page-body`) aside, so everything stays visible and usable.
    Takes the props of `USlideover` that `FormPanel` sets.
-->
<template>
    <Transition name="docked-panel">
        <aside
            v-if="open"
            ref="panelRef"
            :aria-label="title"
            data-state="open"
            class="form-panel docked-panel"
        >
            <slot name="content" />
        </aside>
    </Transition>
</template>

<script setup lang="ts">
const props = defineProps<{ open: boolean; title: string }>();
const emit = defineEmits<{
    'update:open': [open: boolean];
    /** The content is mounted and can take the focus. */
    ready: [];
}>();

const panelRef = ref<HTMLElement | null>(null);
watch(
    () => props.open,
    async (open) => {
        document.documentElement.classList.toggle('has-docked-panel', open);
        if (!open) return;
        await nextTick();
        emit('ready');
    },
    { immediate: true },
);

const onKeydown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !props.open || isOverlayOpen()) return;
    // only ends editing a field
    if ((event.target as HTMLElement).closest?.('[data-keeps-escape]')) return;
    emit('update:open', false);
};
// capture: before an open menu or dialog closes because of the same key
onMounted(() => window.addEventListener('keydown', onKeydown, true));
onBeforeUnmount(() => {
    window.removeEventListener('keydown', onKeydown, true);
    document.documentElement.classList.remove('has-docked-panel');
});
</script>

<style lang="scss">
:root {
    --docked-panel-width: 0px;

    &.has-docked-panel {
        --docked-panel-width: 30rem;
    }
}

// the content of the page, without its header
.page-body {
    padding-right: var(--docked-panel-width);
    transition: padding-right 300ms cubic-bezier(0.32, 0.72, 0, 1);
}

.docked-panel {
    position: fixed;
    z-index: 30;
    top: var(--app-header-height);
    right: 0;
    bottom: 0;
    display: flex;
    width: 30rem;
    border-left: 1px solid var(--surface-border);
    background-color: var(--surface-overlay);

    &-enter-active,
    &-leave-active {
        transition: transform 300ms cubic-bezier(0.32, 0.72, 0, 1);
    }

    &-enter-from,
    &-leave-to {
        transform: translate3d(100%, 0, 0);
    }
}
</style>
