<template>
    <div
        ref="root"
        :class="[
            'trip-description',
            { 'cursor-pointer': toggleOnClick && isShowReadMore },
        ]"
        @click="onClick"
    >
        <div class="relative">
            <div
                ref="contentRef"
                class="overflow-hidden"
                :style="{ maxHeight: isExpanded ? '' : `${maxHeight}px` }"
            >
                <MarkdownRenderer
                    :content="trip.description"
                    class="text-color"
                />
            </div>
            <!-- gradient background at the bottom -->
            <div
                v-if="isShowReadMore && !isExpanded"
                class="pointer-events-none absolute bottom-0 left-0 right-0 h-10 trip-description__bottom-gradient"
            />
        </div>
        <!-- collapsed: the button sits slightly over the fade -->
        <div
            v-if="isShowReadMore"
            :class="[
                'flex justify-start',
                isExpanded ? 'mt-1' : 'relative -mt-4',
            ]"
        >
            <UButton
                v-if="!isExpanded"
                :label="$t('ACTION_READ_MORE')"
                color="neutral"
                variant="ghost"
                size="md"
                trailing
                class="px-0 hover:bg-transparent active:bg-transparent text-color-light hover:text-color"
                icon="i-material-symbols-light-keyboard-arrow-down-rounded"
                @click="isExpanded = true"
            />
            <UButton
                v-else
                :label="$t('ACTION_COLLAPSE')"
                color="neutral"
                variant="ghost"
                size="md"
                trailing
                class="px-0 hover:bg-transparent active:bg-transparent text-color-light hover:text-color"
                icon="i-material-symbols-light-keyboard-arrow-up-rounded"
                @click="collapse"
            />
        </div>
    </div>
</template>

<script lang="ts" setup>
const props = defineProps<{
    trip: Trip | TripShare;
    /** A click anywhere on it expands and collapses it */
    toggleOnClick?: boolean;
}>();
const maxHeight = 100;
const contentRef = ref<HTMLElement | null>(null);
const isShowReadMore = ref(false);
const isExpanded = ref(false);

const root = useTemplateRef('root');
const collapse = async () => {
    isExpanded.value = false;
    await nextTick();
    // its top may be far above: what follows would be shown instead
    if (!root.value) return;
    const { scrollMarginTop } = getComputedStyle(root.value);
    if (root.value.getBoundingClientRect().top < parseFloat(scrollMarginTop)) {
        root.value.scrollIntoView({ block: 'start' });
    }
};

let wasExpanded = false;
const onClick = (event: MouseEvent) => {
    if (!props.toggleOnClick || !isShowReadMore.value) return;
    // links keep working, and the button does it itself
    if ((event.target as HTMLElement).closest('a, button')) return;
    const isSelecting = getSelection()?.type === 'Range';
    if (event.detail <= 1) wasExpanded = isExpanded.value;
    if (!isSelecting) {
        if (isExpanded.value) collapse();
        else isExpanded.value = true;
    } else if (event.detail > 1) {
        // selecting a word starts with a click: take that one back
        isExpanded.value = wasExpanded;
    }
};

const updateShowReadMore = () => {
    if (!contentRef.value) return;
    isShowReadMore.value = contentRef.value.scrollHeight > maxHeight;
};

onMounted(() => {
    nextTick(updateShowReadMore);
    if (process.client) {
        window.addEventListener('resize', updateShowReadMore);
    }
});

onUnmounted(() => {
    if (process.client) {
        window.removeEventListener('resize', updateShowReadMore);
    }
});

// Re-check if trip.description changes
watch(
    () => props.trip.description,
    async () => {
        await nextTick();
        updateShowReadMore();
    },
);
</script>

<style lang="scss">
.trip-description {
    scroll-margin-top: calc(var(--app-header-height, 0px) + 1rem);
    .markdown-content {
        line-height: 1.5;
    }
    &__bottom-gradient {
        background: linear-gradient(
            to bottom,
            transparent 0%,
            var(--trip-description-fade, var(--app-background-color)) 70%
        );
    }
}
</style>
