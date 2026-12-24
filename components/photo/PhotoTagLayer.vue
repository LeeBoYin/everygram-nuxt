<!--
    The tags on top of a photo, which has the size of `width` and `height`.
    While editing, tags can be dragged, moved with the arrow keys and removed.
-->
<template>
    <div class="absolute inset-0 pointer-events-none">
        <div
            v-for="tag in shownTags"
            :key="tag.id"
            class="photo-tag contents"
            :class="{ 'photo-tag--dimmed': isDimmed(tag) }"
        >
            <component
                :is="isEditing ? 'button' : 'span'"
                :type="isEditing ? 'button' : undefined"
                :aria-label="isEditing ? tag.label : undefined"
                class="photo-tag__part absolute z-10 grid place-items-center size-8 -translate-1/2 rounded-full outline-none"
                :class="editingClass"
                :style="{
                    left: `${tag.x * width}px`,
                    top: `${tag.y * height}px`,
                }"
                v-on="isEditing ? getDragListeners(tag) : {}"
                @keydown="isEditing && onKeydown($event, tag)"
            >
                <span
                    class="size-3 rounded-full bg-white ring-4 ring-black/35 shadow"
                />
            </component>
            <span
                :ref="(element) => setLabelRef(tag.id, element)"
                class="photo-tag__part absolute flex items-center max-w-[60%] rounded-full bg-black/70 text-sm leading-5 text-white whitespace-nowrap"
                :class="[
                    editingClass,
                    // hidden until its size is known
                    { invisible: !positions[tag.id] },
                ]"
                :style="{
                    left: `${positions[tag.id]?.left ?? 0}px`,
                    top: `${positions[tag.id]?.top ?? 0}px`,
                }"
                v-on="isEditing ? getDragListeners(tag) : {}"
            >
                <span
                    class="truncate py-1 pl-2.5"
                    :class="{ 'pr-2.5': !isEditing }"
                >
                    {{ tag.label }}
                </span>
                <button
                    v-if="isEditing"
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
    </div>
</template>

<script setup lang="ts">
import type { ViewerTag } from '~/composables/use-photo-tag-labels';
import { isTagOf, layoutTagLabels, toTagPosition } from '~/utils/photo-tags';

const DRAG_DISTANCE = 6;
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
    /** The tags of this item stand out from the others */
    highlight?: Pick<TripPhotoTag, 'type' | 'itemId'>;
}>();
const emit = defineEmits<{
    move: [tag: ViewerTag, position: { x: number; y: number }];
    remove: [tag: ViewerTag];
}>();

const editingClass = computed(() =>
    props.isEditing
        ? 'pointer-events-auto touch-none select-none cursor-grab active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-white'
        : '',
);
const isDimmed = (tag: ViewerTag) =>
    !!props.highlight && !isTagOf(tag, props.highlight);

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
    labelSizes.value = Object.fromEntries(
        [...labels].map(([id, { offsetWidth, offsetHeight }]) => [
            id,
            { width: offsetWidth, height: offsetHeight },
        ]),
    );
};
onMounted(measure);
watch(() => [props.tags, props.width, props.height, props.isEditing], measure, {
    flush: 'post',
});
const positions = computed(() =>
    layoutTagLabels(
        shownTags.value.flatMap(({ id, x, y }) => {
            const size = labelSizes.value[id];
            return size ? [{ id, x, y, ...size }] : [];
        }),
        props,
    ),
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
            if (dragged.value && endEvent.type === 'pointerup') {
                const { x, y } = dragged.value;
                emit('move', tag, { x, y });
            }
            dragged.value = undefined;
        };
        target.addEventListener('pointermove', onMove);
        target.addEventListener('pointerup', onEnd);
        target.addEventListener('pointercancel', onEnd);
    };
    return {
        pointerdown: onPointerdown,
        // a click on the photo adds a tag
        click: (event: Event) => event.stopPropagation(),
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
</style>
