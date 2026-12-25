<!--
    The tags on top of a photo, which has the size of `width` and `height`.
    While editing, tags can be dragged, moved with the arrow keys and removed.
    Otherwise the tag of the item at the mouse stands out, with its outline.
    A click or tap selects it, to show its details: in place of its label, or on a
    phone below the photo. A phone also has no room for many labels: there, only
    the dots are left.
-->
<template>
    <div
        class="absolute inset-0"
        :class="{
            'pointer-events-none': isEditing,
            'cursor-pointer': hoveredId,
        }"
        @pointerdown="pointerType = $event.pointerType"
        @pointermove="onPointermove"
        @pointerleave="onPointerleave"
        @click="onClick"
    >
        <svg
            v-if="outlines.length"
            class="photo-tag__outline absolute inset-0 size-full pointer-events-none fill-white/10"
            aria-hidden="true"
        >
            <template v-for="{ id, points } in outlines" :key="id">
                <polygon
                    :points="points"
                    class="fill-none stroke-black/35 stroke-6"
                />
                <polygon :points="points" class="stroke-white/70 stroke-2" />
            </template>
        </svg>
        <div
            v-for="tag in shownTags"
            :key="tag.id"
            class="photo-tag contents"
            :class="{ 'photo-tag--dimmed': isDimmed(tag) }"
        >
            <button
                type="button"
                :aria-label="`${tag.title} · ${tag.weight}`"
                class="photo-tag__part photo-tag__dot absolute grid place-items-center size-8 -translate-1/2 rounded-full cursor-[inherit] outline-none focus-visible:ring-2 focus-visible:ring-white"
                :class="[editingClass, tag.id === selectedId ? 'z-20' : 'z-10']"
                :style="{
                    left: `${tag.x * width}px`,
                    top: `${tag.y * height}px`,
                }"
                v-on="isEditing ? getDragListeners(tag) : {}"
                @click="onClickDot($event, tag)"
                @keydown="isEditing && onKeydown($event, tag)"
            >
                <span
                    class="rounded-full bg-white shadow"
                    :class="
                        tag.id === selectedId
                            ? 'size-4 ring-4 ring-secondary'
                            : 'size-3 ring-4 ring-[#3d3630]/50'
                    "
                />
            </button>
            <span
                v-if="isLabelled(tag)"
                :ref="(element) => setLabelRef(tag.id, element)"
                class="photo-tag__part absolute flex items-center w-max max-w-[min(60%,11rem)] rounded-[14px] bg-[#3d3630]/75 text-sm leading-5 text-white"
                :class="[
                    editingClass,
                    // hidden until its size is known
                    // and while its card is shown: the others keep their place
                    {
                        invisible: !positions[tag.id] || tag.id === cardTag?.id,
                    },
                ]"
                :style="{
                    left: `${positions[tag.id]?.left ?? 0}px`,
                    top: `${positions[tag.id]?.top ?? 0}px`,
                }"
                v-on="isEditing ? getDragListeners(tag) : {}"
            >
                <span
                    class="min-w-0 py-1 pl-2.5 text-balance wrap-anywhere"
                    :class="{ 'pr-2.5': !hasRemoveButton }"
                    ><span class="photo-tag__text"
                        >{{ isCompact ? tag.brand || tag.name : tag.title }}
                        <span class="whitespace-nowrap"
                            >· {{ tag.weight }}</span
                        ></span
                    ></span
                >
                <button
                    v-if="hasRemoveButton"
                    type="button"
                    class="grid place-items-center size-7 shrink-0 rounded-full cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-white"
                    :aria-label="$t('ACTION_REMOVE_TAG', { name: tag.name })"
                    @pointerdown.stop
                    @click.stop="$emit('remove', tag)"
                >
                    <UIcon
                        name="i-material-symbols-light-close-rounded"
                        class="size-5"
                    />
                </button>
            </span>
        </div>
        <div
            v-if="cardTag"
            ref="card"
            class="absolute z-30 w-max max-w-88 pointer-events-auto cursor-auto"
            :class="{ 'pt-2.5 pr-2.5': removable, invisible: !cardPosition }"
            :style="{
                left: `${cardPosition?.left ?? 0}px`,
                top: `${cardPosition?.top ?? 0}px`,
            }"
            @click.stop
            @pointermove.stop
            @pointerenter="hoveredId = undefined"
        >
            <PhotoTagCard
                :tag="cardTag"
                :removable="removable"
                class="relative"
                @remove="$emit('remove', cardTag)"
            />
        </div>
    </div>
</template>

<script setup lang="ts">
import type { ViewerTag } from '~/composables/use-photo-tag-labels';
import { findTagAt, getOutline, toPolygonPoints } from '~/utils/photo-shapes';
import { isTagOf, layoutTagLabels, toTagPosition } from '~/utils/photo-tags';

const DRAG_DISTANCE = 6;
// how close to an item counts, for thin ones. A finger is less exact.
const HOVER_TOLERANCE = 8;
const TAP_TOLERANCE = 16;
// with more, they would cover each other and the photo
const MAX_COMPACT_LABELS = 5;
const KEY_STEP = 0.01;
const ARROW_KEYS: Record<string, [number, number]> = {
    ArrowLeft: [-KEY_STEP, 0],
    ArrowRight: [KEY_STEP, 0],
    ArrowUp: [0, -KEY_STEP],
    ArrowDown: [0, KEY_STEP],
};

const props = defineProps<{
    tags: ViewerTag[];
    width: number;
    height: number;
    isEditing?: boolean;
    /** On a phone */
    isCompact?: boolean;
    selectedId?: string;
    /** The selected tag has a button to delete it */
    removable?: boolean;
    /** Two fingers are on the photo: not to drag a tag */
    isPinching?: boolean;
    /** The tags of this item stand out from the others */
    highlight?: Pick<TripPhotoTag, 'type' | 'itemId'>;
}>();
const emit = defineEmits<{
    move: [tag: ViewerTag, position: { x: number; y: number }];
    remove: [tag: ViewerTag];
    /** Without a tag, nothing is selected any more */
    select: [tag?: ViewerTag];
}>();

const editingClass = computed(() =>
    props.isEditing
        ? 'pointer-events-auto touch-none select-none cursor-grab active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-white'
        : '',
);

const hasRemoveButton = computed(() => props.isEditing && !props.isCompact);

// the tag of the item at the mouse comes before the selected one
const hoveredId = ref<string>();
const activeTag = computed(() => {
    const find = (id?: string) => props.tags.find((tag) => tag.id === id);
    return props.isEditing
        ? undefined
        : (find(hoveredId.value) ?? find(props.selectedId));
});
const isEmphasized = (tag: ViewerTag) =>
    activeTag.value
        ? tag.id === activeTag.value.id
        : !!props.highlight && isTagOf(tag, props.highlight);
const isDimmed = (tag: ViewerTag) =>
    (!!activeTag.value || !!props.highlight) && !isEmphasized(tag);

const isLabelled = (tag: ViewerTag) =>
    !props.isCompact ||
    (!props.isEditing && props.tags.length <= MAX_COMPACT_LABELS) ||
    tag.id === props.selectedId ||
    (!props.isEditing && isEmphasized(tag));

const outlines = computed(() =>
    props.isEditing
        ? []
        : props.tags.filter(isEmphasized).flatMap(({ id, shape }) => {
              const outline = getOutline(shape);
              return outline
                  ? [{ id, points: toPolygonPoints(outline, props) }]
                  : [];
          }),
);

// the tag being dragged is only saved when it is dropped
const dragged = ref<{ id: string; x: number; y: number }>();
const shownTags = computed(() =>
    props.tags.map((tag) =>
        tag.id === dragged.value?.id ? { ...tag, ...dragged.value } : tag,
    ),
);

// the labels are placed by their real size
const labels = new Map<string, HTMLElement>();
const setLabelRef = (id: string, element: unknown) => {
    if (element) labels.set(id, element as HTMLElement);
    else labels.delete(id);
};
const labelSizes = shallowRef<
    Record<string, { width: number; height: number }>
>({});
const measure = () => {
    // a wrapped text leaves its box as wide as allowed
    for (const element of labels.values()) {
        element.style.width = '';
        const text = element.querySelector<HTMLElement>('.photo-tag__text')!;
        const spare =
            text.parentElement!.clientWidth -
            text.offsetWidth -
            (hasRemoveButton.value ? 10 : 20);
        if (spare > 1)
            element.style.width = `${Math.ceil(element.offsetWidth - spare) + 1}px`;
    }
    labelSizes.value = Object.fromEntries(
        [...labels].map(([id, { offsetWidth, offsetHeight }]) => [
            id,
            { width: offsetWidth, height: offsetHeight },
        ]),
    );
};
onMounted(measure);
watch(
    () => [
        props.tags,
        props.width,
        props.height,
        props.isEditing,
        props.isCompact,
        props.tags
            .filter(isLabelled)
            .map(({ id }) => id)
            .join(),
    ],
    measure,
    { flush: 'post' },
);
const positions = computed(() =>
    layoutTagLabels(
        shownTags.value.flatMap(({ id, x, y }) => {
            const size = labelSizes.value[id];
            return size ? [{ id, x, y, ...size }] : [];
        }),
        props,
        shownTags.value,
    ),
);

// one that is dragged only shows its label
const cardTag = computed(() =>
    props.isCompact || dragged.value
        ? undefined
        : props.tags.find(({ id }) => id === props.selectedId),
);
const card = useTemplateRef('card');
const cardSize = ref<{ width: number; height: number }>();
watch(card, (element, _, onCleanup) => {
    cardSize.value = undefined;
    if (!element) return;
    const observer = new ResizeObserver(() => {
        const { offsetWidth: width, offsetHeight: height } = element;
        cardSize.value = { width, height };
    });
    observer.observe(element);
    onCleanup(() => observer.disconnect());
});
const cardPosition = computed(() => {
    if (!cardTag.value || !cardSize.value) return undefined;
    const { id, x, y } = cardTag.value;
    return layoutTagLabels(
        [{ id, x, y, ...cardSize.value }],
        props,
        props.tags,
    )[id];
});

const findTag = (event: MouseEvent, tolerance: number) => {
    const { left, top } = (
        event.currentTarget as HTMLElement
    ).getBoundingClientRect();
    const point = { x: event.clientX - left, y: event.clientY - top };
    // the labels are on top
    const labelledTag = props.tags.find(({ id }) => {
        const position = positions.value[id];
        const size = labelSizes.value[id];
        return (
            position &&
            size &&
            point.x >= position.left &&
            point.x <= position.left + size.width &&
            point.y >= position.top &&
            point.y <= position.top + size.height
        );
    });
    return labelledTag ?? findTagAt(point, props.tags, props, { tolerance });
};
// not every browser has it on the click event
const pointerType = ref('mouse');
const onPointermove = (event: PointerEvent) => {
    if (props.isEditing || event.pointerType === 'touch') return;
    hoveredId.value = findTag(event, HOVER_TOLERANCE)?.id;
};
const onPointerleave = (event: PointerEvent) => {
    // a finger always leaves
    if (event.pointerType !== 'touch') hoveredId.value = undefined;
};
const toggle = (tag: ViewerTag) =>
    emit('select', tag.id === props.selectedId ? undefined : tag);
const onClick = (event: MouseEvent) => {
    if (props.isEditing) return;
    const tag = findTag(
        event,
        pointerType.value === 'touch' ? TAP_TOLERANCE : HOVER_TOLERANCE,
    );
    if (!tag) return; // a click on the photo
    event.stopPropagation();
    toggle(tag);
};
const onClickDot = (event: MouseEvent, tag: ViewerTag) => {
    if (props.isEditing) {
        emit('select', tag);
    } else if (!event.detail) {
        // the keyboard has no position to find the nearest tag
        event.stopPropagation();
        toggle(tag);
    }
};
watch(
    () => props.isEditing,
    () => (hoveredId.value = undefined),
);

// a new one shows what was chosen: its label may be hidden
watch(
    () => props.tags.map(({ id }) => id),
    (ids, oldIds) => {
        const newId = ids.find((id) => !oldIds.includes(id));
        if (props.isEditing && newId && ids.length > oldIds.length) {
            emit(
                'select',
                props.tags.find(({ id }) => id === newId),
            );
        }
    },
);

let cancelDrag: (() => void) | undefined;
watch(
    () => props.isPinching,
    (isPinching) => isPinching && cancelDrag?.(),
);

const getDragListeners = (tag: ViewerTag) => {
    const onPointerdown = (event: PointerEvent) => {
        if (event.button !== 0 || dragged.value) return;
        const target = event.currentTarget as HTMLElement;
        const start = { x: event.clientX, y: event.clientY };
        let isDragging = false;
        target.setPointerCapture(event.pointerId);

        const onMove = (moveEvent: PointerEvent) => {
            const dx = moveEvent.clientX - start.x;
            const dy = moveEvent.clientY - start.y;
            if (!isDragging && Math.hypot(dx, dy) < DRAG_DISTANCE) return;
            isDragging = true;
            dragged.value = {
                id: tag.id,
                ...toTagPosition(
                    {
                        x: tag.x * props.width + dx,
                        y: tag.y * props.height + dy,
                    },
                    props,
                ),
            };
        };
        const onEnd = (endEvent: PointerEvent) => {
            target.removeEventListener('pointermove', onMove);
            target.removeEventListener('pointerup', onEnd);
            target.removeEventListener('pointercancel', onEnd);
            cancelDrag = undefined;
            if (dragged.value && endEvent.type === 'pointerup') {
                const { x, y } = dragged.value;
                emit('move', tag, { x, y });
                emit('select', tag); // a finger that moved doesn't click
            }
            dragged.value = undefined;
        };
        target.addEventListener('pointermove', onMove);
        target.addEventListener('pointerup', onEnd);
        target.addEventListener('pointercancel', onEnd);
        cancelDrag = () => onEnd(new PointerEvent('pointercancel'));
    };
    return {
        pointerdown: onPointerdown,
        // a click on the photo adds a tag
        click: (event: Event) => {
            event.stopPropagation();
            emit('select', tag);
        },
    };
};

const onKeydown = (event: KeyboardEvent, tag: ViewerTag) => {
    const step = ARROW_KEYS[event.key];
    if (step) {
        emit(
            'move',
            tag,
            toTagPosition(
                { x: tag.x + step[0], y: tag.y + step[1] },
                { width: 1, height: 1 },
            ),
        );
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
        emit('remove', tag);
    } else {
        return;
    }
    event.preventDefault();
    event.stopPropagation(); // the arrow keys also switch photos
};
</script>

<style scoped>
.photo-tag__part {
    transition: opacity 150ms ease;
}
.photo-tag--dimmed .photo-tag__part {
    opacity: 0.35;
}
/* only with a mouse */
.photo-tag__outline {
    display: none;
}
@media (hover: hover) {
    .photo-tag__outline {
        display: block;
    }
}
</style>
