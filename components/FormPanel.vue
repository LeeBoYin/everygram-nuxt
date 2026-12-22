<!--
    Shell of a form with its own URL: a drawer on the right on desktop (the page
    behind stays usable), a full screen page on mobile. The form state must live
    in the parent, as the content is mounted again when the layout switches.
-->
<template>
    <USlideover
        :open="open"
        :title="title"
        :side="isLargeScreen ? 'right' : 'bottom'"
        :modal="!isLargeScreen"
        :overlay="false"
        :content="{
            onOpenAutoFocus,
            onInteractOutside: (event: Event) => event.preventDefault(),
        }"
        :ui="{
            content: [
                'form-panel divide-y-0',
                isLargeScreen
                    ? 'sm:max-w-[30rem]'
                    : 'inset-0 max-h-none sm:max-w-none ring-0 sm:ring-0 shadow-none sm:shadow-none bg-surface-ground',
                isLargeScreen ? '' : 'form-panel--mobile',
                isClosedBySystem ? 'form-panel--instant' : '',
            ],
        }"
        @update:open="(value: boolean) => !value && $emit('close')"
    >
        <template #content>
            <div
                :class="[
                    'flex flex-col w-full min-h-0',
                    isLargeScreen ? 'h-full' : 'form-panel__viewport',
                ]"
            >
                <header
                    v-if="isLargeScreen"
                    class="shrink-0 px-6 pt-4 pb-3 min-w-0"
                >
                    <div class="flex items-center justify-between gap-3">
                        <h2
                            class="text-xl font-semibold text-color leading-7 truncate"
                        >
                            {{ title }}
                        </h2>
                        <!-- the icon lines up with the right edge of the fields -->
                        <UButton
                            color="neutral"
                            variant="ghost"
                            square
                            icon="i-material-symbols-light-close-rounded"
                            :aria-label="$t('ACTION_CLOSE')"
                            class="shrink-0 -mr-2"
                            @click="$emit('close')"
                        />
                    </div>
                    <slot name="status" />
                </header>
                <header v-else class="shrink-0">
                    <div
                        class="form-panel__mobile-bar grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-4"
                    >
                        <!-- the text of the ghost button lines up with the fields -->
                        <div class="justify-self-start -ml-4">
                            <slot name="mobile-left" />
                        </div>
                        <h2 class="text-base font-semibold text-color truncate">
                            {{ title }}
                        </h2>
                        <div class="justify-self-end">
                            <slot name="mobile-right" />
                        </div>
                    </div>
                    <div class="px-4">
                        <slot name="status" />
                    </div>
                </header>

                <div
                    class="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 pt-3 pb-6 lg:px-6 lg:pt-1"
                >
                    <slot />
                </div>

                <footer
                    v-if="isLargeScreen"
                    class="shrink-0 flex items-center justify-end gap-2.5 px-6 py-4 border-t border-surface-border"
                >
                    <slot name="footer" />
                </footer>
                <!-- stays right above the keyboard -->
                <footer
                    v-else-if="$slots['mobile-bottom']"
                    :class="[
                        'shrink-0 px-4 pt-2 border-t border-surface-border bg-surface-ground',
                        isKeyboardOpen
                            ? 'pb-2'
                            : 'pb-[max(0.75rem,env(safe-area-inset-bottom,0px))]',
                    ]"
                >
                    <slot name="mobile-bottom" />
                </footer>
            </div>
        </template>
    </USlideover>
</template>

<script setup lang="ts">
const props = defineProps<{
    open: boolean;
    title: string;
}>();

const emit = defineEmits<{
    close: [];
    /** The content is mounted and can take the focus. */
    ready: [];
}>();

const { isLargeScreen } = useDeviceMeta();
const { isKeyboardOpen } = useKeyboardViewport();

const onOpenAutoFocus = (event: Event) => {
    event.preventDefault();
    emit('ready');
};

// iPhone already animates the swipe back, don't slide the page out again
const isClosedBySystem = ref(false);
const onPopState = (event: PopStateEvent) => {
    isClosedBySystem.value = Boolean(
        (event as PopStateEvent & { hasUAVisualTransition?: boolean })
            .hasUAVisualTransition,
    );
};
watch(
    () => props.open,
    (open) => {
        if (open) isClosedBySystem.value = false;
    },
);
onMounted(() => window.addEventListener('popstate', onPopState));
onBeforeUnmount(() => window.removeEventListener('popstate', onPopState));
</script>

<style lang="scss">
@keyframes form-panel-up {
    from {
        transform: translate3d(0, 100%, 0);
    }
}

@keyframes form-panel-down {
    to {
        transform: translate3d(0, 100%, 0);
    }
}

.form-panel {
    // same speed as the page transitions in eg-custom.scss
    &--mobile[data-state='open'] {
        animation: form-panel-up 380ms cubic-bezier(0.32, 0.72, 0, 1) both;
    }

    &--mobile[data-state='closed'] {
        animation: form-panel-down 380ms cubic-bezier(0.32, 0.72, 0, 1) both;
    }

    &--instant[data-state='closed'] {
        animation: none;
    }

    // The part of the screen that isn't covered by the keyboard
    &__viewport {
        position: absolute;
        left: 0;
        right: 0;
        top: var(--visual-viewport-offset-top, 0);
        height: var(--visual-viewport-height, 100dvh);
    }

    &__mobile-bar {
        height: var(--app-header-height);
    }
}
</style>
