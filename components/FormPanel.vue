<!--
    Shell of a form with its own URL: a drawer on the right on desktop (the page
    behind stays usable), a full screen page on mobile. The form state must live
    in the parent, as the content is mounted again when the layout switches.
-->
<template>
    <!-- overlay: invisible, but it keeps the page behind from scrolling -->
    <USlideover
        :open="open"
        :title="title"
        :side="isLargeScreen ? 'right' : 'bottom'"
        :modal="!isLargeScreen"
        :overlay="!isLargeScreen"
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
                v-on="isLargeScreen ? {} : swipeListeners"
            >
                <header
                    v-if="isLargeScreen"
                    :class="['px-6 pt-4 pb-3 min-w-0', headerClass]"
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
                <header v-else :class="headerClass">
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
                    ref="bodyRef"
                    class="form-panel__body flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 pt-3 pb-6 lg:px-6 lg:pt-1"
                    @scroll.passive="onBodyScroll"
                    @focusin="revealFocusedField"
                    @click="revealFocusedField"
                >
                    <slot />
                </div>

                <!-- replaces the footer while a field shows its options -->
                <div
                    v-if="!isLargeScreen"
                    ref="sheetRef"
                    class="form-panel__sheet shrink-0"
                />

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

const sheetRef = ref<HTMLElement | null>(null);
provide('fieldSheetTarget', sheetRef);

// iOS scrolls to the focused field before the keyboard makes the form smaller,
// and doesn't know about the footer: scroll to it again whenever that changes.
const bodyRef = ref<HTMLElement | null>(null);
const FIELD_MARGIN = 12;
const isScrolled = ref(false);
// the line under the title only shows when fields have scrolled below it
const headerClass = computed(() => [
    'shrink-0 border-b transition-colors',
    isScrolled.value ? 'border-surface-border' : 'border-transparent',
]);
const onBodyScroll = () => {
    isScrolled.value = (bodyRef.value?.scrollTop ?? 0) > 0;
};
const revealFocusedField = async () => {
    if (isLargeScreen.value) return;
    await nextTick();
    const body = bodyRef.value;
    const field = document.activeElement?.closest('[data-field]');
    if (!body || !field || !body.contains(field)) return;
    const bodyRect = body.getBoundingClientRect();
    const fieldRect = field.getBoundingClientRect();
    const above = fieldRect.top - FIELD_MARGIN - bodyRect.top;
    const below = fieldRect.bottom + FIELD_MARGIN - bodyRect.bottom;
    // the top of the field wins when it doesn't fit
    const top = above < 0 ? above : Math.min(above, Math.max(0, below));
    if (top) body.scrollBy({ top, behavior: 'smooth' });
};
watch(bodyRef, (body, _, onCleanup) => {
    onBodyScroll();
    if (!body) return;
    const observer = new ResizeObserver(revealFocusedField);
    observer.observe(body);
    onCleanup(() => observer.disconnect());
});

const onOpenAutoFocus = async (event: Event) => {
    event.preventDefault();
    if (!isLargeScreen.value) {
        // iOS scrolls to the focused field: wait until the page has slid in
        const animations = (event.target as HTMLElement).getAnimations();
        await Promise.allSettled(animations.map(({ finished }) => finished));
        if (!props.open) return;
    }
    emit('ready');
};

const swipeListeners = useSwipeToClose({
    panelSelector: '.form-panel',
    isOpen: () => props.open,
    onClose: () => emit('close'),
});

// iOS also scrolls the page behind to make room for the keyboard
let pageScrollY = 0;
const restorePageScroll = async () => {
    // moving the page before the keyboard is gone misplaces its fixed elements
    const viewport = window.visualViewport;
    for (let i = 0; i < 20 && viewport; i++) {
        if (window.innerHeight - viewport.height < 120) break;
        await new Promise((resolve) => setTimeout(resolve, 50));
    }
    if (!props.open) window.scrollTo(0, pageScrollY);
};
watch(
    () => props.open,
    (open) => {
        if (isLargeScreen.value || !import.meta.client) return;
        if (open) pageScrollY = window.scrollY;
        else restorePageScroll();
    },
    { immediate: true },
);

// the browser already animated going back, don't slide the page out again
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
        animation: form-panel-up 380ms cubic-bezier(0.32, 0.72, 0, 1) backwards;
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

    &__sheet:has(> *) + footer {
        display: none;
    }

    &__mobile-bar {
        height: var(--app-header-height);
    }
}
</style>
