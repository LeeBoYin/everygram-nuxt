<!--
    Options of the focused field, docked at the bottom of a mobile `FormPanel`.
    The field keeps the focus, so the buttons above the keyboard stay available.
-->
<template>
    <Teleport v-if="target" :to="target">
        <div
            :class="[
                'field-sheet flex flex-col min-h-0 px-3 pt-3 bg-surface-overlay rounded-t-3xl ring-1 ring-surface-border shadow-[0_-8px_24px_rgb(0_0_0/0.08)]',
                isToolbarVisible
                    ? 'pb-[env(safe-area-inset-bottom,0px)]'
                    : 'field-sheet--full',
            ]"
            @mousedown.prevent
        >
            <slot />
            <!-- iOS only shows its own buttons together with the keyboard.
                 Other phones don't have these buttons at all. -->
            <div
                v-if="isToolbarVisible"
                class="shrink-0 flex items-center gap-2 -mx-3 px-3 border-t border-surface-border"
            >
                <UButton
                    color="neutral"
                    variant="ghost"
                    square
                    class="w-12 h-11 justify-center"
                    :ui="{ leadingIcon: 'size-10' }"
                    icon="i-material-symbols-light-keyboard-arrow-up-rounded"
                    :aria-label="$t('ACTION_PREVIOUS_FIELD')"
                    :disabled="!steps?.hasPrevious.value"
                    @click="steps?.goPrevious()"
                />
                <UButton
                    color="neutral"
                    variant="ghost"
                    square
                    class="w-12 h-11 justify-center"
                    :ui="{ leadingIcon: 'size-10' }"
                    icon="i-material-symbols-light-keyboard-arrow-down-rounded"
                    :aria-label="$t('ACTION_NEXT_FIELD')"
                    :disabled="!steps?.hasNext.value"
                    @click="steps?.goNext()"
                />
                <UButton
                    color="neutral"
                    variant="ghost"
                    square
                    class="ml-auto w-12 h-11 justify-center"
                    :ui="{ leadingIcon: 'size-10' }"
                    icon="i-material-symbols-light-check-rounded"
                    :aria-label="$t('ACTION_DONE')"
                    @click="finish"
                />
            </div>
        </div>
    </Teleport>
</template>

<script setup lang="ts">
const props = defineProps<{
    /** Previous, next and done buttons, for fields without a keyboard */
    hasButtons?: boolean;
}>();

const isToolbarVisible = computed(() => props.hasButtons && isIOS());
const steps = useFieldSteps();
const finish = () => (document.activeElement as HTMLElement | null)?.blur();

const target = inject<Ref<HTMLElement | null>>('fieldSheetTarget', ref(null));
</script>

<style lang="scss">
@keyframes field-sheet-up {
    from {
        transform: translate3d(0, 100%, 0);
    }
}

.field-sheet {
    // leaves room for the header and the field itself
    max-height: calc(
        var(--visual-viewport-height, 100dvh) - var(
                --form-panel-gap,
                0px
            ) - var(--app-header-height) -
            6rem
    );
    animation: field-sheet-up 250ms cubic-bezier(0.32, 0.72, 0, 1);

    // the space at the bottom scrolls with the options: outside of the list, it
    // would be an empty strip that cuts them off
    &--full > [role='listbox']:last-child,
    &--full > .field-sheet__list:last-child,
    &--full > .field-sheet__action {
        padding-bottom: max(0.75rem, env(safe-area-inset-bottom, 0px));
    }
}
</style>
