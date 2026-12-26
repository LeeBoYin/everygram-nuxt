<!-- Steps with a picture each, one at a time: a dialog, on a phone a sheet -->
<template>
    <component
        :is="isLargeScreen ? UModal : BottomSheet"
        :open="open"
        :is-open="open"
        :title="step?.title"
        :description="step?.description"
        v-bind="
            isLargeScreen
                ? {
                      ui: { content: 'sm:max-w-[36rem] rounded-2xl' },
                      content: { onOpenAutoFocus: focusDialog },
                  }
                : {}
        "
        @update:open="(value: boolean) => !value && onClose()"
        @close="onClose"
    >
        <template #[slotName]>
            <div
                v-if="step"
                class="flex flex-col overflow-y-auto max-lg:-mx-5 max-lg:-mt-4"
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
                    <UButton
                        color="neutral"
                        variant="outline"
                        square
                        class="absolute top-3 right-3 rounded-full"
                        icon="i-material-symbols-light-close-rounded"
                        :aria-label="$t('ACTION_CLOSE')"
                        @click="onClose"
                    />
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
                            class="text-base text-color-light text-balance whitespace-pre-line"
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
                            variant="ghost"
                            :class="{ invisible: index === 0 }"
                            :label="$t('ACTION_PREVIOUS')"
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
                            color="secondary"
                            :class="{ invisible: isLast }"
                            :label="$t('ACTION_NEXT')"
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
const emit = defineEmits<{ close: [] }>();
// a sheet which was never opened says it closed as well
const onClose = () => props.open && emit('close');

const { isLargeScreen } = useDeviceMeta();
/** It opens by itself: a focus ring on the close button would stand out */
const focusDialog = (event: Event) => {
    event.preventDefault();
    (event.target as HTMLElement).focus();
};
// the sheet of a phone has no `content` slot
const slotName = computed(() => (isLargeScreen.value ? 'content' : 'default'));

const index = ref(0);
const step = computed(() => props.steps[index.value]);
const isLast = computed(() => index.value === props.steps.length - 1);
watch(
    () => props.open,
    (open) => open && (index.value = 0),
);
</script>
