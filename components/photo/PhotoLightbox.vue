<!--
    Shows photos on the full screen: swipe, arrow keys or buttons switch between
    them, two fingers zoom. A click on a tag shows its details. On a phone, a tap
    next to the tags hides everything but the photo. With `isEditing`, a click on
    the photo asks for a new tag.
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
                <!-- keeps its place while hidden, so the photo doesn't move -->
                <header
                    :class="barClass"
                    class="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-2 lg:px-4 pb-2 pt-[max(0.5rem,env(safe-area-inset-top,0px))]"
                >
                    <!-- as high as its button: the photo keeps its size -->
                    <div class="min-h-11">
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
                            v-if="
                                isLargeScreen &&
                                !isEditing &&
                                photo?.tags.length
                            "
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
                            isEditing || isZoomed
                                ? 'overflow-hidden'
                                : 'overflow-x-auto'
                        "
                        @scroll.passive="onScroll"
                        @pointerdown.passive="shownTarget = undefined"
                        @wheel.passive="shownTarget = undefined"
                    >
                        <!-- by index: the browser scrolls along with an element that moves -->
                        <div
                            v-for="(item, itemIndex) in photos"
                            :key="itemIndex"
                            class="size-full shrink-0 snap-center snap-always lg:px-24"
                            :inert="itemIndex !== index"
                        >
                            <PhotoSlide
                                :photo="item"
                                :alt="title"
                                :is-active="itemIndex === index"
                                :show-tags="
                                    isLargeScreen ? areTagsShown : areBarsShown
                                "
                                :is-compact="!isLargeScreen"
                                :selected-id="selectedTag?.id"
                                :is-editing="isEditing && itemIndex === index"
                                :removable="removable"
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
                                @select="selectedId = $event?.id"
                                @click-photo="onClickPhoto"
                                @zoom="itemIndex === index && onZoom($event)"
                            />
                        </div>
                    </div>
                    <template v-if="photos.length > 1 && !isEditing">
                        <UButton
                            v-for="{ step, icon, label, side } in arrows"
                            :key="step"
                            color="neutral"
                            variant="ghost"
                            square
                            :icon="icon"
                            :aria-label="label"
                            :disabled="!photos[index + step]"
                            class="hidden lg:flex absolute top-1/2 -translate-y-1/2 size-20 rounded-full"
                            :ui="{ leadingIcon: 'size-12' }"
                            :class="side"
                            @click="show(index + step)"
                        />
                    </template>
                    <AppStatusChip in-panel />
                </div>

                <PhotoTagCard
                    v-if="selectedTag && !isLargeScreen"
                    :tag="selectedTag"
                    :removable="removable"
                    class="absolute z-30 inset-x-3 mx-auto max-w-md bottom-[max(0.75rem,env(safe-area-inset-bottom,0px))]"
                    @remove="$emit('remove', selectedTag)"
                />
                <!-- as high as with a button, or the photo changes its size -->
                <footer
                    :class="barClass"
                    class="min-h-16 px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] flex items-center justify-center text-center text-sm text-color-light"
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
    /** Tags can be deleted, also while not editing */
    removable?: boolean;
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
const { isLargeScreen } = useDeviceMeta();
const photo = computed(() => props.photos[index.value]);

const areTagsShown = ref(true);
const toggleLabel = computed(() =>
    t(areTagsShown.value ? 'ACTION_HIDE_TAGS' : 'ACTION_SHOW_TAGS'),
);
// a phone has no button for the tags: they go together with the bars
const areBarsShown = ref(true);
const barClass = computed(() => [
    'transition-opacity duration-150',
    { 'opacity-0 invisible': !areBarsShown.value },
]);

const selectedId = ref<string>();
const selectedTag = computed(() =>
    photo.value?.tags.find(({ id }) => id === selectedId.value),
);
const onClickPhoto = () => {
    if (selectedTag.value) selectedId.value = undefined;
    else if (!isLargeScreen.value) areBarsShown.value = !areBarsShown.value;
};
watch(
    [() => photo.value?.id, () => props.isEditing, areTagsShown],
    () => (selectedId.value = undefined),
);
watch(isLargeScreen, () => (areBarsShown.value = true));

const arrows = computed(() => [
    {
        step: -1,
        icon: 'i-material-symbols-light-chevron-left-rounded',
        label: t('ACTION_PREVIOUS_PHOTO'),
        side: 'left-2',
    },
    {
        step: 1,
        icon: 'i-material-symbols-light-chevron-right-rounded',
        label: t('ACTION_NEXT_PHOTO'),
        side: 'right-2',
    },
]);

const onEscape = () => (props.isEditing ? emit('stopEditing') : emit('close'));

const track = useTemplateRef('track');
const isZoomed = ref(false);
// `index` only has its new value after the parent has updated
const scrollToIndex = (behavior: ScrollBehavior, target = index.value) =>
    track.value?.scrollTo({
        left: target * track.value.clientWidth,
        behavior,
    });
const onZoom = (value: boolean) => {
    isZoomed.value = value;
    // the first finger may already have moved it
    if (value) scrollToIndex('instant');
};
/** Scrolling smoothly to this one, past the others */
const shownTarget = ref<number>();
const show = (newIndex: number) => {
    if (props.isEditing || !props.photos[newIndex]) return;
    index.value = newIndex;
    shownTarget.value = newIndex;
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

// at once and not when it stops: until then, the buttons and the tags would be
// the ones of the previous photo, and using them would scroll back to it
const onScroll = () => {
    const element = track.value;
    if (!element?.clientWidth || isZoomed.value) return;
    const newIndex = Math.round(element.scrollLeft / element.clientWidth);
    if (shownTarget.value !== undefined) {
        if (newIndex === shownTarget.value) shownTarget.value = undefined;
        return;
    }
    if (props.photos[newIndex]) index.value = newIndex;
};
watch(track, (element, _, onCleanup) => {
    if (!element) return;
    areTagsShown.value = true;
    areBarsShown.value = true;
    isZoomed.value = false;
    selectedId.value = undefined;
    // also keeps the photo when the window is resized
    const observer = new ResizeObserver(() => scrollToIndex('instant'));
    observer.observe(element);
    onCleanup(() => observer.disconnect());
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
    --color-surface-hover: var(--surface-hover);
}
.photo-lightbox__track {
    touch-action: pan-x; /* two fingers zoom the photo, not the page */
    scrollbar-width: none;
    overscroll-behavior-x: contain;
}
.photo-lightbox__track::-webkit-scrollbar {
    display: none;
}
</style>
