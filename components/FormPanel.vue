<!--
    Shell of a form. The form state must live in the parent, as the content is
    mounted again when the layout switches.
    - By default a drawer on the right on desktop (the page behind stays usable)
      and a full screen page on mobile, for something with its own URL.
      `docked`: on desktop it pushes the page aside instead of covering it.
    - `is-dialog`: a dialog on desktop and a sheet on mobile, for a short task on
      top of the page. `is-large`: as high as the screen and wide on desktop.
-->
<template>
    <component
        :is="shell.is"
        :open="open"
        :title="title"
        v-bind="shell.props"
        @update:open="(value: boolean) => !value && $emit('close')"
    >
        <template #content>
            <div
                :class="[
                    'flex flex-col w-full min-h-0',
                    isLargeScreen ? 'h-full' : 'form-panel__viewport',
                    { relative: isFloating },
                ]"
                v-on="touchListeners"
            >
                <AppStatusChip in-panel />
                <header
                    v-if="isLargeScreen"
                    ref="headerRef"
                    :class="[
                        'px-6 min-w-0',
                        headerClass,
                        isFloating
                            ? [
                                  'absolute inset-x-0 top-0 z-10 py-2',
                                  {
                                      'bg-(--surface-overlay)/75 backdrop-blur-md':
                                          isScrolled,
                                  },
                              ]
                            : 'pt-4 pb-3',
                    ]"
                >
                    <!-- the icons line up with the edges of the fields -->
                    <div
                        v-if="$slots.actions"
                        class="flex items-center gap-1 -mx-2"
                    >
                        <UTooltip
                            :text="$t('ACTION_COLLAPSE_PANEL')"
                            :content="{ side: 'bottom' }"
                            ><UButton
                                color="neutral"
                                variant="ghost"
                                square
                                icon="i-material-symbols-light-keyboard-double-arrow-right-rounded"
                                :aria-label="$t('ACTION_COLLAPSE_PANEL')"
                                @click="$emit('close')"
                        /></UTooltip>
                        <h2
                            v-if="!hideTitle"
                            class="min-w-0 truncate text-lg font-semibold text-color"
                        >
                            {{ title }}
                        </h2>
                        <div class="ml-auto shrink-0 flex items-center gap-1">
                            <slot name="actions" />
                        </div>
                    </div>
                    <div v-else class="flex items-center justify-between gap-3">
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
                    <div v-if="$slots.toolbar" class="pt-3">
                        <slot name="toolbar" />
                    </div>
                </header>
                <header v-else :class="headerClass">
                    <!-- tapping it also closes the sheet, for who can't drag it -->
                    <button
                        v-if="isDialog"
                        type="button"
                        class="relative block w-9 h-[5px] mt-2 -mb-1 mx-auto rounded-full bg-eg-brown-300 dark:bg-white/25 outline-none focus-visible:ring-2 focus-visible:ring-primary after:absolute after:-inset-x-8 after:-top-2 after:-bottom-4"
                        :aria-label="$t('ACTION_CLOSE')"
                        @click="$emit('close')"
                    />
                    <div
                        class="form-panel__mobile-bar grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-4"
                    >
                        <!-- the text of the ghost button lines up with the fields -->
                        <div
                            :class="[
                                'justify-self-start',
                                hideTitle ? '-ml-2.5' : '-ml-4',
                            ]"
                        >
                            <slot name="mobile-left" />
                        </div>
                        <h2
                            :class="[
                                'text-base font-semibold text-color truncate transition-all duration-200',
                                { 'opacity-0 translate-y-1': !isTitleVisible },
                            ]"
                        >
                            {{ title }}
                        </h2>
                        <div
                            v-if="hideTitle"
                            class="justify-self-end flex items-center gap-1 -mr-2"
                        >
                            <slot name="actions" />
                        </div>
                        <div v-else class="justify-self-end">
                            <slot name="mobile-right" />
                        </div>
                    </div>
                    <!-- close to the title, which has space below it. Without a
                         message it must not make the header lower. -->
                    <div
                        :class="[
                            'px-4 empty:hidden',
                            isDialog ? '-mt-3.5' : '-mt-2.5',
                        ]"
                    >
                        <slot name="status" />
                    </div>
                    <slot name="toolbar" />
                </header>

                <div
                    ref="bodyRef"
                    class="form-panel__body flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 pt-3 pb-6 lg:px-6 lg:pt-1"
                    @scroll.passive="onBodyScroll"
                    @focusin="revealFocusedField"
                    @click="revealFocusedField"
                    :style="
                        isFloating && {
                            paddingTop: `${headerHeight}px`,
                            scrollPaddingTop: `${headerHeight}px`,
                        }
                    "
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
                    v-if="isLargeScreen && $slots.footer"
                    class="shrink-0 flex items-center justify-end gap-2.5 px-6 py-4 border-t border-surface-border"
                >
                    <slot name="footer" />
                </footer>
                <!-- stays right above the keyboard -->
                <footer
                    v-else-if="!isLargeScreen && $slots['mobile-bottom']"
                    :class="[
                        'shrink-0 px-4 pt-2 border-t border-surface-border',
                        isKeyboardOpen
                            ? 'pb-2'
                            : 'pb-[max(0.75rem,env(safe-area-inset-bottom,0px))]',
                    ]"
                >
                    <slot name="mobile-bottom" />
                </footer>
                <!-- something to know about the content, always in view -->
                <footer
                    v-else-if="$slots.note && !isKeyboardOpen"
                    class="form-panel__note shrink-0 flex items-start gap-1.5 px-4 lg:px-6 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] border-t border-surface-border text-sm leading-5 text-color-light"
                >
                    <slot name="note" />
                </footer>
            </div>
        </template>
    </component>
</template>

<script setup lang="ts">
import { DockedPanel, UModal, USlideover } from '#components';

const props = defineProps<{
    open: boolean;
    title: string;
    /**
     * Only read by screen readers. On mobile it shows when the element with
     * `data-panel-title` has scrolled out of view, like on other pages.
     */
    hideTitle?: boolean;
    /** On desktop, pushes the page aside below the app header */
    docked?: boolean;
    isDialog?: boolean;
    isLarge?: boolean;
    /** On desktop the content scrolls under the header, which blurs it */
    floatingHeader?: boolean;
}>();

const emit = defineEmits<{
    close: [];
    /** The content is mounted and can take the focus. */
    ready: [];
}>();

const { isLargeScreen } = useDeviceMeta();
const { isKeyboardOpen } = useKeyboardViewport();

// its height changes with the status below the title
const headerRef = ref<HTMLElement | null>(null);
const headerHeight = ref(0);
const isFloating = computed(() => isLargeScreen.value && props.floatingHeader);
watch(headerRef, (header, _, onCleanup) => {
    if (!header) return;
    const observer = new ResizeObserver(() => {
        headerHeight.value = header.offsetHeight;
    });
    observer.observe(header);
    onCleanup(() => observer.disconnect());
});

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
const isPastTitle = ref(false);
const isTitleVisible = computed(() => !props.hideTitle || isPastTitle.value);
const onBodyScroll = () => {
    const body = bodyRef.value;
    isScrolled.value = (body?.scrollTop ?? 0) > 0;
    const titleElement = body?.querySelector('[data-panel-title]');
    isPastTitle.value =
        !!body &&
        !!titleElement &&
        titleElement.getBoundingClientRect().bottom <
            body.getBoundingClientRect().top;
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

// it covers the page completely
const isSettled = ref(false);
watch(
    () => props.open,
    () => {
        isSettled.value = false;
    },
);

const onReady = () => {
    isSettled.value = true;
    emit('ready');
};
const onOpenAutoFocus = async (event: Event) => {
    event.preventDefault();
    if (!isLargeScreen.value) {
        // iOS scrolls to the focused field: wait until the page has slid in
        const animations = (event.target as HTMLElement).getAnimations();
        await Promise.allSettled(animations.map(({ finished }) => finished));
        if (!props.open) return;
    }
    onReady();
};

const closeOptions = {
    panelSelector: '.form-panel',
    isOpen: () => props.open,
    onClose: () => emit('close'),
};
const swipeListeners = useSwipeToClose(closeOptions);
const dragListeners = useDragDownToClose({
    ...closeOptions,
    overlaySelector: '.form-panel-overlay',
    ignoreSelector: '.form-panel__sheet',
});
const touchListeners = computed(() => {
    if (isLargeScreen.value) return {};
    return props.isDialog ? dragListeners : swipeListeners;
});

defineExpose({ scrollToTop: () => bodyRef.value?.scrollTo(0, 0) });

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
    (open, wasOpen) => {
        if (isLargeScreen.value || !import.meta.client) return;
        if (open) pageScrollY = window.scrollY;
        // a panel which is mounted closed has moved nothing
        else if (wasOpen) restorePageScroll();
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

// moves like a page: `plugins/page-transitions.client.ts` animates it together
// with the page behind, or the page itself was opened with it
const isMovedAsPage = usePanelPageTransition();
const isOpenFromStart = ref(props.open);
watch(
    () => props.open,
    () => {
        isOpenFromStart.value = false;
    },
);
const isStill = computed(
    () =>
        !props.isDialog &&
        (isClosedBySystem.value ||
            (!isLargeScreen.value &&
                (isMovedAsPage.value || isOpenFromStart.value))),
);

// Nothing outside closes it, except the dark backdrop of a dialog: `close` is
// the same as its close button, which asks first when something would be lost
const onInteractOutside = (event: Event) => {
    event.preventDefault();
    if (!props.isDialog) return;
    const { originalEvent } = (event as CustomEvent).detail;
    const target = originalEvent.target as Element;
    if (originalEvent.type !== 'pointerdown') return;
    if (!target.matches('[data-slot="overlay"]')) return;
    // a menu or list on top of it: the first tap only closes that
    if (document.querySelector('[data-reka-popper-content-wrapper]')) return;
    emit('close');
};
const content = { onOpenAutoFocus, onInteractOutside };
const shell = computed(() => {
    if (isLargeScreen.value) {
        if (props.isDialog) {
            return {
                is: UModal,
                props: {
                    content,
                    ui: {
                        content: [
                            'form-panel divide-y-0',
                            props.isLarge ? 'h-full max-w-[1200px]' : '',
                        ].join(' '),
                    },
                },
            };
        }
        if (props.docked) return { is: DockedPanel, props: { onReady } };
        return {
            is: USlideover,
            props: {
                side: 'right' as const,
                modal: false,
                overlay: false,
                content,
                ui: { content: getPanelClass('sm:max-w-[30rem]') },
            },
        };
    }
    const mobileClass =
        'w-full max-w-none max-h-none sm:max-w-none ring-0 sm:ring-0 shadow-none sm:shadow-none bg-surface-ground';
    return {
        is: USlideover,
        props: {
            side: props.isDialog ? ('bottom' as const) : ('right' as const),
            content,
            ui: props.isDialog
                ? {
                      overlay:
                          'form-panel-overlay bg-black/45 dark:bg-black/65',
                      content: `form-panel form-panel--sheet divide-y-0 inset-x-0 bottom-0 rounded-t-3xl ${mobileClass}`,
                  }
                : {
                      // the overlay is invisible, but it keeps the page behind
                      // from scrolling
                      content: getPanelClass(
                          `form-panel--page inset-0 ${mobileClass}`,
                          isSettled.value && isKeyboardOpen.value
                              ? 'form-panel--above-keyboard'
                              : '',
                      ),
                  },
        },
    };
});
const getPanelClass = (...classes: string[]) =>
    [
        // linked: has its own URL, see `plugins/android-back.client.ts`
        'form-panel form-panel--linked divide-y-0',
        ...classes,
        isStill.value ? 'form-panel--instant' : '',
    ].join(' ');

onMounted(() => window.addEventListener('popstate', onPopState));
onBeforeUnmount(() => window.removeEventListener('popstate', onPopState));
</script>

<style lang="scss">
@keyframes form-panel-up {
    from {
        transform: translate3d(0, 100%, 0);
    }
}

@keyframes form-panel-from-right {
    from {
        transform: translate3d(100%, 0, 0);
    }
}

@keyframes form-panel-to-right {
    to {
        transform: translate3d(100%, 0, 0);
    }
}

// from where a finger left it
@keyframes form-panel-overlay-out {
    to {
        opacity: 0;
    }
}

.form-panel-overlay[data-state='closed'] {
    animation: form-panel-overlay-out 380ms ease-out both;
}

@keyframes form-panel-down {
    to {
        transform: translate3d(0, 100%, 0);
    }
}

// iOS moves the panel up with the keyboard. What it leaves uncovered, behind the
// see-through bar on top of the keyboard, would show the page.
// The sheet reaches further down instead, as the page is visible above it.
:root:has(.form-panel--above-keyboard[data-state='open']:not([data-swiping]))
    #__nuxt {
    visibility: hidden;
}

.form-panel {
    // same speed as the page transitions in eg-custom.scss
    // like the sheets of iOS: up to the status bar
    &--sheet {
        --form-panel-gap: calc(env(safe-area-inset-top, 0px) + 0.625rem);

        top: calc(
            var(--visual-viewport-offset-top, 0px) + var(--form-panel-gap)
        );

        &::after {
            content: '';
            position: absolute;
            top: 100%;
            left: 0;
            right: 0;
            height: 50dvh;
            background: inherit;
        }

        .form-panel__viewport {
            top: 0;
            height: calc(
                var(--visual-viewport-height, 100dvh) - var(--form-panel-gap)
            );
        }
    }

    &--sheet[data-state='open'] {
        animation: form-panel-up 380ms cubic-bezier(0.32, 0.72, 0, 1) backwards;
    }

    &--sheet[data-state='closed'] {
        animation: form-panel-down 380ms cubic-bezier(0.32, 0.72, 0, 1) both;
    }

    &--page[data-state='open'] {
        animation: form-panel-from-right 380ms cubic-bezier(0.32, 0.72, 0, 1)
            backwards;
    }

    &--page[data-state='closed'] {
        animation: form-panel-to-right 380ms cubic-bezier(0.32, 0.72, 0, 1) both;
    }

    &--instant[data-state] {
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
