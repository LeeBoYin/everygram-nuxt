<!-- Steps with a picture each, one at a time: a dialog, on a phone a sheet. It
     can't be dismissed: the actions of the last step have to close it. -->
<template>
    <component
        :is="isLargeScreen ? UModal : BottomSheet"
        :open="open"
        :is-open="open"
        :title="step?.title"
        :description="step?.description"
        :dismissible="false"
        v-bind="
            isLargeScreen
                ? {
                      ui: { content: 'sm:max-w-[36rem] rounded-2xl' },
                      content: { onOpenAutoFocus: focusDialog },
                  }
                : {}
        "
    >
        <template #[slotName]>
            <div
                v-if="step"
                class="flex flex-col overflow-y-auto max-lg:-mx-5 max-lg:-mt-4"
                @touchstart.passive="onTouchStart"
                @touchend.passive="onTouchEnd"
            >
                <div
                    class="relative h-64 lg:h-80 shrink-0 overflow-hidden bg-eg-brown-200 dark:bg-surface-subtle rounded-t-2xl"
                >
                    <div
                        class="absolute inset-0 pointer-events-none select-none"
                        aria-hidden="true"
                    >
                        <slot name="media" :index="index" />
                    </div>
                </div>
                <div class="flex flex-col gap-5 px-6 lg:px-8 pt-6 lg:pb-7">
                    <div
                        class="flex flex-col gap-2 text-center min-h-[5.5rem] lg:min-h-[4.5rem]"
                        aria-live="polite"
                    >
                        <h2
                            class="text-xl lg:text-2xl font-bold text-color text-balance"
                        >
                            {{ step.title }}
                        </h2>
                        <p
                            class="w-full max-w-[17rem] lg:max-w-[24rem] mx-auto text-base text-color-light whitespace-pre-line"
                        >
                            {{ step.description }}
                        </p>
                    </div>
                    <!-- side by side on a phone, to keep the sheet from scrolling -->
                    <div
                        v-if="isLast"
                        class="flex flex-row-reverse lg:flex-col gap-2"
                    >
                        <slot name="actions" />
                    </div>
                    <div class="flex items-center justify-between min-h-10">
                        <UButton
                            color="neutral"
                            variant="link"
                            size="xl"
                            square
                            class="text-color-lighter"
                            :class="{ invisible: index === 0 }"
                            icon="i-material-symbols-light-arrow-back-rounded"
                            :aria-label="$t('ACTION_PREVIOUS')"
                            @click="index--"
                        />
                        <div class="flex gap-2" aria-hidden="true">
                            <span
                                v-for="(_, i) in steps"
                                :key="i"
                                :class="[
                                    'size-2 rounded-full',
                                    i === index
                                        ? 'bg-primary'
                                        : 'bg-surface-border-strong',
                                ]"
                            />
                        </div>
                        <UButton
                            color="neutral"
                            variant="link"
                            size="xl"
                            square
                            class="text-color-lighter"
                            :class="{ invisible: isLast }"
                            icon="i-material-symbols-light-arrow-forward-rounded"
                            :aria-label="$t('ACTION_NEXT')"
                            @click="index++"
                        />
                    </div>
                </div>
            </div>
        </template>
    </component>
</template>

<script setup lang="ts">
import { UModal, BottomSheet } from '#components';

const props = defineProps<{
    open: boolean;
    steps: { title: string; description: string }[];
}>();

const { isLargeScreen } = useDeviceMeta();
/** It opens by itself: a focus ring on the first button would stand out */
const focusDialog = (event: Event) => {
    event.preventDefault();
    (event.target as HTMLElement).focus();
};
// the sheet of a phone has no `content` slot
const slotName = computed(() => (isLargeScreen.value ? 'content' : 'default'));

const index = ref(0);
const step = computed(() => props.steps[index.value]);
const isLast = computed(() => index.value === props.steps.length - 1);
// swiping sideways turns the page as well
const SWIPE_DISTANCE = 50;
let touchStart: { x: number; y: number } | undefined;
const onTouchStart = ({ touches }: TouchEvent) => {
    const [touch] = touches;
    touchStart =
        touches.length === 1
            ? { x: touch!.clientX, y: touch!.clientY }
            : undefined;
};
const onTouchEnd = ({ changedTouches }: TouchEvent) => {
    const touch = changedTouches[0];
    if (!touchStart || !touch) return;
    const dx = touch.clientX - touchStart.x;
    const dy = touch.clientY - touchStart.y;
    touchStart = undefined;
    if (Math.abs(dx) < SWIPE_DISTANCE || Math.abs(dx) <= Math.abs(dy)) return;
    const next = index.value + (dx < 0 ? 1 : -1);
    if (props.steps[next]) index.value = next;
};
watch(
    () => props.open,
    (open) => open && (index.value = 0),
);
</script>
