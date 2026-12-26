<!--
    Makes an image of a trip photo with its tagged gears, and shares it. Only
    what is on the canvas is in the image: the buttons on top of it are not.
-->
<template>
    <!-- the bottom bar of Safari on iOS has the color of the modal: the panel's -->
    <UModal
        :open="isOpen"
        fullscreen
        :title="$t('ACTION_SHARE_PHOTO')"
        :ui="{
            overlay: 'bg-surface-card dark:bg-surface-card',
            content: 'bg-surface-card',
        }"
        @update:open="(value: boolean) => !value && close()"
    >
        <template #content>
            <div
                class="share-editor relative flex flex-col h-full select-none"
                data-testid="photo-share-editor"
            >
                <header
                    class="flex items-center justify-between gap-2 pl-3 pr-4 pb-2 pt-[max(0.5rem,env(safe-area-inset-top,0px))]"
                >
                    <UButton
                        color="neutral"
                        variant="ghost"
                        size="xl"
                        square
                        class="size-11 justify-center"
                        icon="i-material-symbols-light-close-rounded"
                        :aria-label="$t('ACTION_CLOSE')"
                        @click="close"
                    />
                    <UButton
                        color="neutral"
                        variant="ghost"
                        size="md"
                        class="min-w-0"
                        :icon="
                            hasLabels
                                ? 'i-material-symbols-light-visibility-off-outline-rounded'
                                : 'i-material-symbols-light-visibility-outline-rounded'
                        "
                        :label="
                            $t(
                                hasLabels
                                    ? 'ACTION_HIDE_ALL_LABELS'
                                    : 'ACTION_SHOW_ALL_LABELS',
                            )
                        "
                        :disabled="!geometry || hasError"
                        @click="toggleLabels"
                    />
                    <UButton
                        v-if="!isLargeScreen"
                        color="secondary"
                        size="xl"
                        square
                        class="size-11 justify-center rounded-full"
                        :icon="
                            canShare
                                ? 'i-material-symbols-light-ios-share-rounded'
                                : 'i-material-symbols-light-download-rounded'
                        "
                        :aria-label="shareLabel"
                        :loading="!file && !hasError"
                        :disabled="!file"
                        data-testid="share-image"
                        @click="share"
                    />
                    <!-- keeps the middle in the middle -->
                    <span v-else class="size-11" aria-hidden="true" />
                </header>

                <div
                    ref="stage"
                    class="share-editor__stage relative flex-1 min-h-0 mx-4 mb-4 touch-none"
                    @click.capture="onZoomClickCapture"
                >
                    <div
                        v-if="hasError"
                        role="alert"
                        class="flex flex-col items-center justify-center gap-3 size-full text-center"
                    >
                        {{ $t('ERROR_LOAD_SHARE_IMAGE') }}
                        <UButton
                            color="neutral"
                            variant="outline"
                            size="lg"
                            :label="$t('ACTION_RETRY')"
                            @click="retry"
                        />
                    </div>
                    <div v-else class="contents">
                        <div
                            class="absolute rounded-lg shadow-lg ring-1 ring-black/5 dark:ring-surface-border-strong"
                            :class="{ 'cursor-grabbing': isMoving }"
                            :style="cardStyle"
                            data-testid="share-card"
                            v-on="listeners"
                            @click.capture="onClickCapture"
                        >
                            <canvas
                                ref="canvas"
                                class="block size-full rounded-lg"
                                role="img"
                                :aria-label="canvasLabel"
                            />
                            <template v-if="geometry">
                                <p :id="hintId" class="sr-only">
                                    {{ $t('TEXT_MOVE_WITH_ARROW_KEYS') }}
                                </p>
                                <!-- below the labels, which are for the keyboard too -->
                                <button
                                    v-for="marker in geometry.markers"
                                    :key="marker.id"
                                    type="button"
                                    class="share-editor__marker"
                                    :class="
                                        isMoving
                                            ? 'cursor-grabbing'
                                            : 'cursor-pointer'
                                    "
                                    :style="toPosition(marker)"
                                    tabindex="-1"
                                    aria-hidden="true"
                                    data-testid="share-marker"
                                    @click="onClickMarker($event, marker.id)"
                                />
                                <button
                                    v-for="hit in geometry.hits"
                                    :key="hit.id"
                                    type="button"
                                    class="absolute rounded outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                    :class="
                                        isMoving
                                            ? 'cursor-grabbing'
                                            : 'cursor-pointer'
                                    "
                                    :style="toPercent(hit.rect)"
                                    :aria-describedby="
                                        geometry.hasMovableLabels
                                            ? hintId
                                            : undefined
                                    "
                                    @keydown="onKeydown($event, hit.id)"
                                    :aria-label="
                                        $t('ACTION_HIDE_LABEL', {
                                            name: nameOf(hit.id),
                                        })
                                    "
                                    @click="hiddenIds.add(hit.id)"
                                />
                                <button
                                    v-for="ghost in geometry.hidden"
                                    :key="ghost.id"
                                    type="button"
                                    class="share-editor__marker cursor-pointer"
                                    :style="toPosition(ghost)"
                                    :aria-label="
                                        $t('ACTION_SHOW_LABEL', {
                                            name: nameOf(ghost.id),
                                        })
                                    "
                                    @pointerdown.stop
                                    @click="onClickMarker($event, ghost.id)"
                                >
                                    <!-- browsers draw a dashed border differently -->
                                    <svg
                                        viewBox="0 0 18 18"
                                        class="share-editor__ghost"
                                        aria-hidden="true"
                                    >
                                        <circle
                                            cx="9"
                                            cy="9"
                                            r="8"
                                            pathLength="90"
                                            stroke-dasharray="6.5 3.5"
                                        />
                                    </svg>
                                </button>
                            </template>
                        </div>
                    </div>
                </div>

                <footer
                    class="flex flex-col gap-3 w-full mx-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom,0px))] bg-surface-card rounded-t-2xl sm:w-105 sm:mb-6 sm:pb-4 sm:rounded-2xl sm:shadow-lg"
                >
                    <SegmentedSelect
                        v-model="format"
                        :options="formats"
                        size="xs"
                        class="self-center"
                        :aria-label="$t('LABEL_IMAGE_RATIO')"
                    />
                    <div
                        class="flex items-center justify-center min-[360px]:gap-1"
                    >
                        <template v-if="format !== 'original'">
                            <UTooltip
                                v-for="option in layouts"
                                :key="option.value"
                                :text="option.label"
                            >
                                <button
                                    type="button"
                                    class="share-editor__option"
                                    :aria-label="option.label"
                                    :aria-pressed="layout === option.value"
                                    @click="layout = option.value"
                                >
                                    <UIcon :name="option.icon" class="size-6" />
                                </button>
                            </UTooltip>
                            <span
                                class="w-px h-6 mx-1 min-[360px]:mx-2 bg-surface-border"
                                aria-hidden="true"
                            />
                        </template>
                        <UTooltip
                            v-for="option in themes"
                            :key="option.value"
                            :text="option.label"
                        >
                            <button
                                type="button"
                                class="share-editor__color"
                                :aria-label="option.label"
                                :aria-pressed="theme === option.value"
                                @click="theme = option.value"
                            >
                                <span
                                    :style="{ backgroundColor: option.color }"
                                >
                                    <img
                                        v-if="option.value === 'photo'"
                                        :src="photo.thumbnail.url"
                                        alt=""
                                    />
                                </span>
                            </button>
                        </UTooltip>
                        <span
                            class="w-px h-6 mx-1 min-[360px]:mx-2 bg-surface-border"
                            aria-hidden="true"
                        />
                        <UDropdownMenu :items="contentItems">
                            <button
                                type="button"
                                class="share-editor__option"
                                :aria-label="$t('ACTION_CHOOSE_CONTENT')"
                                :title="$t('ACTION_CHOOSE_CONTENT')"
                                data-testid="share-content"
                            >
                                <UIcon
                                    name="i-material-symbols-light-sell-outline"
                                    class="size-6"
                                />
                            </button>
                        </UDropdownMenu>
                    </div>
                    <UButton
                        v-if="isLargeScreen"
                        color="secondary"
                        size="xl"
                        block
                        :icon="
                            canShare
                                ? 'i-material-symbols-light-ios-share-rounded'
                                : 'i-material-symbols-light-download-rounded'
                        "
                        :label="shareLabel"
                        :loading="!file && !hasError"
                        :disabled="!file"
                        data-testid="share-image"
                        @click="share"
                    />
                </footer>
            </div>
        </template>
    </UModal>
</template>

<script setup lang="ts">
import type {
    ShareTagDetail,
    ViewerPhoto,
} from '~/composables/use-photo-tag-labels';
import { getContainedRect } from '~/utils/photo-tags';
import { swapScreens } from '~/utils/swap-screens';
import {
    SHARE_COLORS,
    type ShareCard,
    type ShareGeometry,
    type ShareMarker,
    type ShareTheme,
} from '~/utils/draw-share-image';
import {
    MAX_SHARE_FIELDS,
    SHARE_FIELDS,
    getDefaultShareLayout,
    getShareLabel,
    type ShareField,
    type ShareFormat,
    type ShareLayout,
    type ShareRect,
} from '~/utils/share-image-layout';

const props = defineProps<{
    photo: ViewerPhoto;
    /** By the id of the tag */
    details: Record<string, ShareTagDetail>;
    title: string;
}>();
const emit = defineEmits<{ close: [] }>();

const isOpen = ref(false);
onBeforeMount(() => {
    const color = colorMode.value === 'dark' ? '#3a3530' : '#e3dfd8';
    swapScreens(color, () => (isOpen.value = true));
});
// back to the photo viewer
const close = () => swapScreens('#000', () => emit('close'));

const { t } = useI18n();
const { formatWeight } = useLangUtils();
const colorMode = useColorMode();
const { isLargeScreen } = useDeviceMeta();

const format = ref<ShareFormat>('story');
const layout = ref<ShareLayout>(
    getDefaultShareLayout(props.photo.image.height / props.photo.image.width),
);
// the card only, not the editor around it
const chosenTheme = ref<ShareTheme>('photo');
// the original has no background: only its labels have a color
const theme = computed({
    get: () =>
        format.value === 'original' && chosenTheme.value === 'photo'
            ? 'dark'
            : chosenTheme.value,
    set: (value) => (chosenTheme.value = value),
});
const fields = ref<ShareField[]>(['name', 'weight']);
const hasTitle = ref(true);
const hiddenIds = reactive(new Set<string>());

const nameOf = (id: string) => props.details[id]?.name ?? '';

// the image that is drawn, see `useShareImage` below
const drawn = shallowRef<ShareGeometry>();
const {
    moves,
    isMoving,
    hasTarget,
    cancelDrag,
    onKeydown,
    listeners,
    onClickCapture,
} = useShareDrag(drawn);
const hintId = useId();

const card = computed<ShareCard>(() => {
    const tags = props.photo.tags.filter(({ id }) => props.details[id]);
    const visible = tags.filter(({ id }) => !hiddenIds.has(id));
    const toAnchor = ({ id, x, y, shape }: (typeof tags)[number]) => ({
        id,
        x,
        y,
        box: shape?.box,
    });
    const isFramed = format.value !== 'original';
    return {
        format: format.value,
        layout: layout.value,
        theme: theme.value,
        title: isFramed && hasTitle.value ? props.title : '',
        tags: visible.map((tag) => {
            const { name, brand, weight, quantity } = props.details[tag.id]!;
            const weightText = formatWeight(weight);
            return {
                ...toAnchor(tag),
                ...getShareLabel(fields.value, {
                    name,
                    brand,
                    weight:
                        quantity > 1
                            ? `${weightText} ×${quantity}`
                            : weightText,
                }),
            };
        }),
        hiddenTags: tags.filter(({ id }) => hiddenIds.has(id)).map(toAnchor),
        moves: moves.value,
        isMoving: isMoving.value,
    };
});

const hasLabels = computed(() => card.value.tags.length > 0);
const toggleLabels = () => {
    if (hasLabels.value) {
        card.value.tags.forEach(({ id }) => hiddenIds.add(id));
    } else {
        hiddenIds.clear();
    }
};

const canvas = useTemplateRef('canvas');
const { file, geometry, hasError, canShare, share, retry } = useShareImage(
    canvas,
    () => props.photo.image.url,
    card,
);
watch(geometry, (value) => (drawn.value = value), { flush: 'sync' });
const shareLabel = computed(() =>
    t(canShare.value ? 'ACTION_SHARE' : 'ACTION_DOWNLOAD_IMAGE'),
);
const canvasLabel = computed(() =>
    card.value.tags
        .map(({ name, detail }) => `${name} ${detail}`.trim())
        .join(', '),
);

// as large as fits in the space between the buttons
const stage = useTemplateRef('stage');
const stageSize = ref({ width: 0, height: 0 });
watch(stage, (element, _, onCleanup) => {
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
        if (entry) stageSize.value = entry.contentRect;
    });
    observer.observe(element);
    onCleanup(() => observer.disconnect());
});
const {
    rect: cardRect,
    resetZoom,
    onClickCapture: onZoomClickCapture,
} = usePinchZoom({
    box: stage,
    boxSize: stageSize,
    baseRect: computed(() =>
        getContainedRect(
            stageSize.value,
            geometry.value ?? { width: 0, height: 0 },
        ),
    ),
    // a finger on a label moves the label
    canPan: () => !hasTarget(),
    onPinch: cancelDrag,
});
watch([format, stageSize], resetZoom);
const cardStyle = computed(() => ({
    left: `${cardRect.value.left}px`,
    top: `${cardRect.value.top}px`,
    width: `${cardRect.value.width}px`,
    height: `${cardRect.value.height}px`,
}));
const toPercent = ({ x, y, w, h }: ShareRect) => {
    const { width, height } = geometry.value!;
    return {
        left: `${(x / width) * 100}%`,
        top: `${(y / height) * 100}%`,
        width: `${(w / width) * 100}%`,
        height: `${(h / height) * 100}%`,
    };
};

const toPosition = ({ x, y }: ShareMarker) => {
    const { width, height } = geometry.value!;
    return {
        left: `${(x / width) * 100}%`,
        top: `${(y / height) * 100}%`,
    };
};
/**
 * Hides a label, or shows it again. The buttons are larger than what they are
 * for, and cover each other: the nearest one to the finger counts.
 */
const onClickMarker = (event: MouseEvent, id: string) => {
    const { width, markers, hidden } = geometry.value!;
    const card = (event.currentTarget as Element).parentElement!;
    const box = card.getBoundingClientRect();
    const scale = width / box.width;
    const getDistance = ({ x, y }: ShareMarker) =>
        Math.hypot(
            (event.clientX - box.left) * scale - x,
            (event.clientY - box.top) * scale - y,
        );
    // the keyboard clicks without a place
    const nearest = event.detail
        ? [...markers, ...hidden].reduce((best, marker) =>
              getDistance(marker) < getDistance(best) ? marker : best,
          ).id
        : id;
    if (!hiddenIds.delete(nearest)) hiddenIds.add(nearest);
};

const themes = computed(() => [
    ...(format.value === 'original'
        ? []
        : [
              {
                  value: 'photo' as const,
                  label: t('LABEL_SHARE_THEME_PHOTO'),
                  color: SHARE_COLORS.photo.background,
              },
          ]),
    {
        value: 'light' as const,
        label: t('LABEL_THEME_LIGHT'),
        color: SHARE_COLORS.light.background,
    },
    {
        value: 'dark' as const,
        label: t('LABEL_THEME_DARK'),
        color: SHARE_COLORS.dark.background,
    },
]);
const layouts = computed(() => [
    {
        value: 'lines' as const,
        label: t('LABEL_SHARE_LAYOUT_LINES'),
        icon: 'i-material-symbols-light-line-end-circle-outline-rounded',
    },
    {
        value: 'list' as const,
        label: t('LABEL_SHARE_LAYOUT_LIST'),
        icon: 'i-material-symbols-light-format-list-numbered-rounded',
    },
]);

const formats = computed(() => [
    { value: 'story' as const, label: t('LABEL_SHARE_FORMAT_STORY') },
    { value: 'post' as const, label: t('LABEL_SHARE_FORMAT_POST') },
    { value: 'original' as const, label: t('LABEL_SHARE_FORMAT_ORIGINAL') },
]);

const toggle = (label: string, state: Ref<boolean>) => ({
    type: 'checkbox' as const,
    label,
    checked: state.value,
    onUpdateChecked: (checked: boolean) => (state.value = checked),
    // stays open: there may be more to change
    onSelect: (event: Event) => event.preventDefault(),
});
const toggleField = (field: ShareField, label: string) => {
    const checked = fields.value.includes(field);
    return {
        type: 'checkbox' as const,
        label,
        checked,
        // at least one, and no more than the label has room for
        disabled: checked
            ? fields.value.length === 1
            : fields.value.length >= MAX_SHARE_FIELDS,
        onUpdateChecked: (value: boolean) =>
            (fields.value = SHARE_FIELDS.filter((item) =>
                item === field ? value : fields.value.includes(item),
            )),
        onSelect: (event: Event) => event.preventDefault(),
    };
};
const contentItems = computed(() => [
    [
        { type: 'label' as const, label: t('LABEL_SHARE_FIELDS') },
        toggleField('brand', t('LABEL_BRAND')),
        toggleField('name', t('LABEL_NAME')),
        toggleField('weight', t('LABEL_WEIGHT')),
    ],
    ...(format.value === 'original'
        ? []
        : [[toggle(t('LABEL_SHARE_TRIP_TITLE'), hasTitle)]]),
]);
</script>

<style scoped>
/* darker than a light card and lighter than a dark one, to show their edges */
.share-editor {
    background: #e3dfd8;
}
:global(.dark .share-editor) {
    background: #3a3530;
}
/* zoomed, the card may use the space around it, but not cover the buttons */
.share-editor__stage {
    clip-path: inset(-0.5rem -1rem -1rem);
}
/* see `swapScreens` */
@supports (-webkit-touch-callout: none) {
    :global(.is-swapping-screens :is([role='dialog'], [data-slot='overlay'])),
    :global(body:has(.share-editor) [role='dialog']:has(.photo-lightbox)),
    :global(
        body:has(.share-editor)
            [data-slot='overlay']:has(+ [role='dialog'] .photo-lightbox)
    ) {
        visibility: hidden;
    }
}
.share-editor__option,
.share-editor__color {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: 9999px;
    cursor: pointer;
}
.share-editor__option {
    color: var(--text-color-light);
}
.share-editor__option[aria-pressed='true'] {
    background: var(--surface-subtle);
    color: var(--text-color);
}
.share-editor__color span {
    width: 26px;
    height: 26px;
    overflow: hidden;
    border: 1px solid var(--surface-border-strong);
    border-radius: 9999px;
}
.share-editor__color img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    /* larger than the circle: the edge of the blur is transparent */
    transform: scale(1.5);
    filter: blur(3px) brightness(0.8);
}
.share-editor__color[aria-pressed='true'] span {
    outline: 2px solid var(--ui-secondary);
    outline-offset: 2px;
}
.share-editor__marker {
    position: absolute;
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    transform: translate(-50%, -50%);
}
.share-editor__ghost {
    width: 18px;
    height: 18px;
    overflow: visible;
    fill: none;
    stroke: #fff;
    stroke-width: 2;
    opacity: 0.85;
    filter: drop-shadow(0 0 2px rgb(0 0 0 / 0.7));
}
</style>
