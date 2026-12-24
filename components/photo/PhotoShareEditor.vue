<!--
    Makes an image of a trip photo with its tagged gears, and shares it. Only
    what is on the canvas is in the image: the buttons on top of it are not.
-->
<template>
    <UModal
        :open="true"
        fullscreen
        :title="$t('ACTION_SHARE_PHOTO')"
        @update:open="(value: boolean) => !value && $emit('close')"
    >
        <template #content>
            <div
                class="share-editor relative flex flex-col h-full select-none"
                :class="{ 'share-editor--dark': isDark }"
                :style="{ backgroundColor: colors.background }"
                data-testid="photo-share-editor"
            >
                <header
                    class="flex items-center justify-between gap-2 px-3 pb-2 pt-[max(0.75rem,env(safe-area-inset-top,0px))]"
                >
                    <UTooltip :text="$t('ACTION_CLOSE')">
                        <button
                            type="button"
                            class="share-editor__button"
                            :aria-label="$t('ACTION_CLOSE')"
                            @click="$emit('close')"
                        >
                            <UIcon
                                name="i-material-symbols-light-close-rounded"
                                class="size-6"
                            />
                        </button>
                    </UTooltip>
                    <div class="flex items-center gap-2">
                        <div class="share-editor__switch">
                            <UTooltip
                                v-for="option in themes"
                                :key="option.label"
                                :text="option.label"
                            >
                                <button
                                    type="button"
                                    :aria-label="option.label"
                                    :aria-pressed="isDark === option.value"
                                    @click="isDark = option.value"
                                >
                                    <UIcon :name="option.icon" class="size-6" />
                                </button>
                            </UTooltip>
                        </div>
                        <UDropdownMenu
                            v-if="contentItems.length"
                            :items="contentItems"
                        >
                            <button
                                type="button"
                                class="share-editor__button"
                                :aria-label="$t('ACTION_CHOOSE_CONTENT')"
                                :title="$t('ACTION_CHOOSE_CONTENT')"
                            >
                                <UIcon
                                    name="i-material-symbols-light-tune-rounded"
                                    class="size-6"
                                />
                            </button>
                        </UDropdownMenu>
                    </div>
                </header>

                <div ref="stage" class="flex-1 min-h-0 mx-3">
                    <div
                        v-if="hasError"
                        role="alert"
                        class="flex flex-col items-center justify-center gap-3 size-full text-center"
                        :style="{ color: colors.ink }"
                    >
                        {{ $t('ERROR_LOAD_SHARE_IMAGE') }}
                        <button
                            type="button"
                            class="share-editor__button px-4"
                            @click="retry"
                        >
                            {{ $t('ACTION_RETRY') }}
                        </button>
                    </div>
                    <div v-else class="grid place-items-center size-full">
                        <div class="relative" :style="cardStyle">
                            <canvas
                                ref="canvas"
                                class="block size-full"
                                role="img"
                                :aria-label="canvasLabel"
                            />
                            <template v-if="geometry">
                                <button
                                    v-for="hit in geometry.hits"
                                    :key="hit.id"
                                    type="button"
                                    class="absolute rounded cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                    :style="toPercent(hit.rect)"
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
                                    class="share-editor__ghost"
                                    :style="{
                                        left: `${(ghost.x / geometry.width) * 100}%`,
                                        top: `${(ghost.y / geometry.height) * 100}%`,
                                    }"
                                    :aria-label="
                                        $t('ACTION_SHOW_LABEL', {
                                            name: nameOf(ghost.id),
                                        })
                                    "
                                    @click="hiddenIds.delete(ghost.id)"
                                />
                            </template>
                        </div>
                    </div>
                </div>

                <footer
                    class="flex items-center justify-between gap-3 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))]"
                >
                    <div class="flex items-center gap-2 min-w-0">
                        <UDropdownMenu :items="formatItems">
                            <button
                                type="button"
                                class="share-editor__button gap-1 px-3 whitespace-nowrap"
                                :aria-label="`${$t('LABEL_IMAGE_RATIO')}: ${formatOption.label}`"
                                data-testid="share-format"
                            >
                                <UIcon
                                    :name="formatOption.icon"
                                    class="size-6"
                                />
                                {{ formatOption.label }}
                                <UIcon
                                    name="i-material-symbols-light-keyboard-arrow-down-rounded"
                                    class="size-5"
                                />
                            </button>
                        </UDropdownMenu>
                        <div
                            v-if="format !== 'original'"
                            class="share-editor__switch"
                        >
                            <UTooltip
                                v-for="option in layouts"
                                :key="option.value"
                                :text="option.label"
                            >
                                <button
                                    type="button"
                                    :aria-label="option.label"
                                    :aria-pressed="layout === option.value"
                                    @click="layout = option.value"
                                >
                                    <UIcon :name="option.icon" class="size-6" />
                                </button>
                            </UTooltip>
                        </div>
                    </div>
                    <UTooltip :text="shareLabel">
                        <UButton
                            color="primary"
                            size="xl"
                            square
                            class="rounded-full size-14 shrink-0 justify-center shadow-lg"
                            :icon="
                                canShare
                                    ? 'i-material-symbols-light-ios-share-rounded'
                                    : 'i-material-symbols-light-download-rounded'
                            "
                            :loading="!file && !hasError"
                            :disabled="!file"
                            :aria-label="shareLabel"
                            data-testid="share-image"
                            @click="share"
                        />
                    </UTooltip>
                </footer>
            </div>
        </template>
    </UModal>
</template>

<script setup lang="ts">
import { SHARE_COLORS, type ShareCard } from '~/utils/draw-share-image';
import {
    getDefaultShareLayout,
    getShareTotalWeight,
    type ShareFormat,
    type ShareLayout,
    type ShareRect,
} from '~/utils/share-image-layout';

export type ShareTagDetail = {
    name: string;
    /** Of one of them */
    weight: number;
    quantity: number;
    /** The same for the tags of one item */
    itemKey: string;
};

const props = defineProps<{
    photo: import('~/composables/use-photo-tag-labels').ViewerPhoto;
    /** By the id of the tag */
    details: Record<string, ShareTagDetail>;
    title: string;
}>();
defineEmits<{ close: [] }>();

const { t } = useI18n();
const { formatWeight } = useLangUtils();
const colorMode = useColorMode();

const format = ref<ShareFormat>('story');
const layout = ref<ShareLayout>(
    getDefaultShareLayout(props.photo.image.height / props.photo.image.width),
);
// follows the app at first, without changing its setting
const isDark = ref(colorMode.value === 'dark');
const hasTitle = ref(true);
const hasTotal = ref(true);
const hiddenIds = reactive(new Set<string>());

const colors = computed(() => SHARE_COLORS[isDark.value ? 'dark' : 'light']);
const nameOf = (id: string) => props.details[id]?.name ?? '';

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
    const total = getShareTotalWeight(
        visible.map(({ id }) => props.details[id]!),
    );
    return {
        format: format.value,
        layout: layout.value,
        isDark: isDark.value,
        title: isFramed && hasTitle.value ? props.title : '',
        totalText: isFramed && hasTotal.value ? formatWeight(total) : '',
        tags: visible.map((tag) => {
            const { name, weight, quantity } = props.details[tag.id]!;
            const weightText = formatWeight(weight);
            return {
                ...toAnchor(tag),
                name,
                weightText:
                    quantity > 1 ? `${weightText} ×${quantity}` : weightText,
            };
        }),
        hiddenTags: tags.filter(({ id }) => hiddenIds.has(id)).map(toAnchor),
    };
});

const canvas = useTemplateRef('canvas');
const { file, geometry, hasError, canShare, share, retry } = useShareImage(
    canvas,
    () => props.photo.image.url,
    card,
);
const shareLabel = computed(() =>
    t(canShare.value ? 'ACTION_SHARE' : 'ACTION_DOWNLOAD_IMAGE'),
);
const canvasLabel = computed(() =>
    card.value.tags
        .map(({ name, weightText }) => `${name} ${weightText}`)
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
const cardStyle = computed(() => {
    if (!geometry.value) return { width: '0', height: '0' };
    const ratio = geometry.value.height / geometry.value.width;
    const width = Math.min(
        stageSize.value.width,
        stageSize.value.height / ratio,
    );
    return { width: `${width}px`, height: `${width * ratio}px` };
});
const toPercent = ({ x, y, w, h }: ShareRect) => {
    const { width, height } = geometry.value!;
    return {
        left: `${(x / width) * 100}%`,
        top: `${(y / height) * 100}%`,
        width: `${(w / width) * 100}%`,
        height: `${(h / height) * 100}%`,
    };
};

const themes = computed(() => [
    {
        value: false,
        label: t('LABEL_THEME_LIGHT'),
        icon: 'i-material-symbols-light-light-mode-outline-rounded',
    },
    {
        value: true,
        label: t('LABEL_THEME_DARK'),
        icon: 'i-material-symbols-light-dark-mode-outline-rounded',
    },
]);
const layouts = computed(() => [
    {
        value: 'lines' as const,
        label: t('LABEL_SHARE_LAYOUT_LINES'),
        icon: 'i-material-symbols-light-schema-outline-rounded',
    },
    {
        value: 'list' as const,
        label: t('LABEL_SHARE_LAYOUT_LIST'),
        icon: 'i-material-symbols-light-format-list-numbered-rounded',
    },
]);

const formats = computed(() => [
    {
        value: 'story' as const,
        label: t('LABEL_SHARE_FORMAT_STORY'),
        menuLabel: `${t('LABEL_SHARE_USE_STORY')} 16:9`,
        icon: 'i-material-symbols-light-crop-portrait-outline',
    },
    {
        value: 'post' as const,
        label: t('LABEL_SHARE_FORMAT_POST'),
        menuLabel: `${t('LABEL_SHARE_USE_POST')} 4:3`,
        icon: 'i-material-symbols-light-grid-view-outline-rounded',
    },
    {
        value: 'original' as const,
        label: t('LABEL_SHARE_FORMAT_ORIGINAL'),
        menuLabel: t('LABEL_SHARE_FORMAT_ORIGINAL'),
        icon: 'i-material-symbols-light-image-outline-rounded',
    },
]);
const formatOption = computed(() =>
    formats.value.find(({ value }) => value === format.value)!,
);
const formatItems = computed(() =>
    formats.value.map(({ value, menuLabel, icon }) => ({
        type: 'checkbox' as const,
        label: menuLabel,
        icon,
        checked: format.value === value,
        onUpdateChecked: () => (format.value = value),
    })),
);

const toggle = (label: string, state: Ref<boolean>) => ({
    type: 'checkbox' as const,
    label,
    checked: state.value,
    onUpdateChecked: (checked: boolean) => (state.value = checked),
    // stays open: there may be more to change
    onSelect: (event: Event) => event.preventDefault(),
});
const contentItems = computed(() => [
    ...(format.value === 'original'
        ? []
        : [
              toggle(t('LABEL_SHARE_TRIP_TITLE'), hasTitle),
              toggle(t('LABEL_SHARE_TOTAL_WEIGHT'), hasTotal),
          ]),
    ...(hiddenIds.size
        ? [
              {
                  label: t('ACTION_SHOW_ALL_LABELS'),
                  icon: 'i-material-symbols-light-visibility-outline-rounded',
                  onSelect: () => hiddenIds.clear(),
              },
          ]
        : []),
]);
</script>

<style scoped>
/* not the theme of the app: the card and the editor have their own */
.share-editor {
    --ink: #2b2622;
    --control: #ffffff;
    --control-active: #e8e4dd;
}
.share-editor--dark {
    --ink: #f2efe9;
    --control: #2c2926;
    --control-active: #4a453f;
}
.share-editor__button,
.share-editor__switch {
    min-height: 44px;
    border-radius: 9999px;
    background: var(--control);
    color: var(--ink);
    box-shadow: 0 1px 4px rgb(0 0 0 / 0.18);
}
.share-editor__button {
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 44px;
    cursor: pointer;
}
.share-editor__switch {
    display: flex;
    padding: 2px;
}
.share-editor__switch button {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 9999px;
    cursor: pointer;
}
.share-editor__switch button[aria-pressed='true'] {
    background: var(--control-active);
}
.share-editor__ghost {
    position: absolute;
    width: 44px;
    height: 44px;
    transform: translate(-50%, -50%);
    cursor: pointer;
}
.share-editor__ghost::after {
    content: '';
    position: absolute;
    inset: 13px;
    border: 2px dashed #fff;
    border-radius: 9999px;
    filter: drop-shadow(0 0 2px rgb(0 0 0 / 0.7));
}
</style>
