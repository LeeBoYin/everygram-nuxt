<template>
    <div class="trip-description">
        <div class="relative">
            <div
                ref="contentRef"
                class="overflow-hidden"
                :style="{ maxHeight: isExpanded ? '' : `${maxHeight}px` }"
            >
                <MarkdownRenderer
                    :content="trip.description"
                    :class="['text-color line-height-3']"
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
                @click="isExpanded = false"
            />
        </div>
    </div>
</template>

<script lang="ts" setup>
const props = defineProps<{
    trip: Trip | TripShare;
}>();
const maxHeight = 100;
const contentRef = ref<HTMLElement | null>(null);
const isShowReadMore = ref(false);
const isExpanded = ref(false);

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
    &__bottom-gradient {
        background: linear-gradient(
            to bottom,
            transparent 0%,
            var(--trip-description-fade, var(--app-background-color)) 70%
        );
    }
}
</style>
