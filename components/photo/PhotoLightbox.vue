<!--
    Shows photos on the full screen: swipe, arrow keys or buttons switch between
    them. With `isEditing`, a click on the photo asks for a new tag.
-->
<template>
    <UModal
        :open="open"
        fullscreen
        :title="title"
        :ui="{ content: 'dark bg-black text-color divide-y-0' }"
        @update:open="(value: boolean) => !value && onEscape()"
    >
        <template #content>
            <div
                ref="root"
                class="photo-lightbox relative flex flex-col h-full select-none"
            >
                <header
                    class="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-2 lg:px-4 pb-2 pt-[max(0.5rem,env(safe-area-inset-top,0px))]"
                >
                    <div>
                        <UButton
                            v-if="!isEditing"
                            color="neutral"
                            variant="ghost"
                            size="lg"
                            square
                            icon="i-material-symbols-light-close-rounded"
                            :aria-label="$t('ACTION_CLOSE')"
                            @click="$emit('close')"
                        />
                    </div>
                    <div class="text-base text-color tabular-nums">
                        <template v-if="photos.length > 1">
                            {{ index + 1 }} / {{ photos.length }}
                        </template>
                    </div>
                    <div class="flex items-center justify-end gap-1">
                        <UTooltip
                            v-if="!isEditing && photo?.tags.length"
                            :text="toggleLabel"
                        >
                            <UButton
                                color="neutral"
                                variant="ghost"
                                size="lg"
                                square
                                :icon="
                                    areTagsShown
                                        ? 'i-material-symbols-light-visibility-outline-rounded'
                                        : 'i-material-symbols-light-visibility-off-outline-rounded'
                                "
                                :aria-label="toggleLabel"
                                @click="areTagsShown = !areTagsShown"
                            />
                        </UTooltip>
                        <slot name="actions" />
                    </div>
                </header>

                <div class="relative flex-1 min-h-0">
                    <div
                        ref="track"
                        class="photo-lightbox__track flex size-full snap-x snap-mandatory"
                        :class="
                            isEditing ? 'overflow-hidden' : 'overflow-x-auto'
                        "
                        @scroll.passive="onScroll"
                    >
                        <!-- by index: the browser scrolls along with an element that moves -->
                        <div
                            v-for="(item, itemIndex) in photos"
                            :key="itemIndex"
                            class="size-full shrink-0 snap-center snap-always lg:px-16"
                            :inert="itemIndex !== index"
                        >
                            <PhotoSlide
                                :photo="item"
                                :alt="title"
                                :is-active="itemIndex === index"
                                :show-tags="areTagsShown"
                                :is-editing="isEditing && itemIndex === index"
                                :highlight="highlight"
                                :pending-position="
                                    itemIndex === index
                                        ? pendingPosition
                                        : undefined
                                "
                                @place="$emit('place', $event)"
                                @move="
                                    (tag, position) =>
                                        $emit('move', tag, position)
                                "
                                @remove="$emit('remove', $event)"
                            />
                        </div>
                    </div>
                    <template v-if="photos.length > 1 && !isEditing">
                        <UButton
                            v-for="{ step, icon, label, side } in arrows"
                            :key="step"
                            color="neutral"
                            variant="ghost"
                            size="lg"
                            square
                            :icon="icon"
                            :aria-label="label"
                            :disabled="!photos[index + step]"
                            class="hidden lg:flex absolute top-1/2 -translate-y-1/2"
                            :class="side"
                            @click="show(index + step)"
                        />
                    </template>
                    <AppStatusChip in-panel />
                </div>

                <footer
                    class="min-h-12 px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] flex items-center justify-center text-center text-sm text-color-light"
                >
                    <slot name="footer" />
                </footer>
            </div>
        </template>
    </UModal>
</template>

<script setup lang="ts">
import type {
    ViewerPhoto,
    ViewerTag,
} from '~/composables/use-photo-tag-labels';

const index = defineModel<number>('index', { required: true });
const props = defineProps<{
    open: boolean;
    title: string;
    photos: ViewerPhoto[];
    isEditing?: boolean;
    highlight?: Pick<TripPhotoTag, 'type' | 'itemId'>;
    pendingPosition?: { x: number; y: number };
}>();
const emit = defineEmits<{
    close: [];
    /** Escape, or the back button of Android, while editing */
    stopEditing: [];
    place: [position: { x: number; y: number }];
    move: [tag: ViewerTag, position: { x: number; y: number }];
    remove: [tag: ViewerTag];
}>();

const { t } = useI18n();
const photo = computed(() => props.photos[index.value]);

const areTagsShown = ref(true);
const toggleLabel = computed(() =>
    t(areTagsShown.value ? 'ACTION_HIDE_TAGS' : 'ACTION_SHOW_TAGS'),
);
const arrows = computed(() => [
    {
        step: -1,
        icon: 'i-material-symbols-light-chevron-left-rounded',
        label: t('ACTION_PREVIOUS_PHOTO'),
        side: 'left-3',
    },
    {
        step: 1,
        icon: 'i-material-symbols-light-chevron-right-rounded',
        label: t('ACTION_NEXT_PHOTO'),
        side: 'right-3',
    },
]);

const onEscape = () => (props.isEditing ? emit('stopEditing') : emit('close'));

const track = useTemplateRef('track');
// `index` only has its new value after the parent has updated
const scrollToIndex = (behavior: ScrollBehavior, target = index.value) =>
    track.value?.scrollTo({
        left: target * track.value.clientWidth,
        behavior,
    });
const show = (newIndex: number) => {
    if (props.isEditing || !props.photos[newIndex]) return;
    index.value = newIndex;
    scrollToIndex('smooth', newIndex);
};

// on the window: the focus may be on the dialog around it, or on nothing after
// a button is gone. Not for keys pressed in a menu or dialog on top.
const root = useTemplateRef('root');
const onKeydown = (event: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    const target = event.target as HTMLElement;
    if (!step || event.defaultPrevented || !root.value) return;
    if (!target.contains(root.value) && !root.value.contains(target)) return;
    event.preventDefault();
    show(index.value + step);
};
watch(root, (element, _, onCleanup) => {
    if (!element) return;
    window.addEventListener('keydown', onKeydown);
    onCleanup(() => window.removeEventListener('keydown', onKeydown));
});

let settleTimer: ReturnType<typeof setTimeout> | undefined;
const onScroll = () => {
    // only when it stops: scrolling smoothly passes other photos
    clearTimeout(settleTimer);
    settleTimer = setTimeout(() => {
        const element = track.value;
        if (!element?.clientWidth) return;
        const newIndex = Math.round(element.scrollLeft / element.clientWidth);
        if (props.photos[newIndex]) index.value = newIndex;
    }, 80);
};
watch(track, (element, _, onCleanup) => {
    if (!element) return;
    areTagsShown.value = true;
    // also keeps the photo when the window is resized
    const observer = new ResizeObserver(() => scrollToIndex('instant'));
    observer.observe(element);
    onCleanup(() => {
        observer.disconnect();
        clearTimeout(settleTimer);
    });
});
// stays on the same photo when it moves to another place
watch(
    () => props.photos.map(({ id }) => id),
    async (ids, oldIds) => {
        if (ids.join() === oldIds.join()) return;
        const movedTo = ids.indexOf(oldIds[index.value] ?? '');
        index.value =
            movedTo >= 0
                ? movedTo
                : Math.max(0, Math.min(index.value, ids.length - 1));
        await nextTick();
        scrollToIndex('instant');
    },
);
</script>

<style scoped>
/* these are resolved for the theme of the page, but it is always dark in here */
.photo-lightbox {
    --color-surface-card: var(--surface-card);
    --color-surface-subtle: var(--surface-subtle);
    --color-surface-border: var(--surface-border);
}
.photo-lightbox__track {
    scrollbar-width: none;
    overscroll-behavior-x: contain;
}
.photo-lightbox__track::-webkit-scrollbar {
    display: none;
}
</style>
