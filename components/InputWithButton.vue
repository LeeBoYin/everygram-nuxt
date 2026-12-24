<!-- A text input with a small button inside, at its end. The button is only
     there on desktop unless `showOnPhones`, for an action which has no other
     way on a phone. Everything else is passed to `UInput`. -->
<template>
    <UInput
        ref="input"
        v-model="value"
        v-bind="$attrs"
        :ui="{
            base: showOnPhones
                ? 'pe-(--button-space)'
                : 'max-lg:pe-3.5 lg:pe-(--button-space)',
            trailing: showOnPhones ? 'pe-1' : 'pe-1 max-lg:hidden',
        }"
        :style="{ '--button-space': buttonSpace }"
    >
        <template #trailing>
            <span ref="buttonWrap" class="flex">
                <UButton
                    color="primary"
                    variant="soft"
                    size="sm"
                    class="h-8"
                    :icon="buttonIcon"
                    :label="buttonLabel"
                    @click="emit('button-click')"
                />
            </span>
        </template>
    </UInput>
</template>

<script setup lang="ts">
defineOptions({ inheritAttrs: false });
defineProps<{
    buttonLabel: string;
    buttonIcon?: string;
    showOnPhones?: boolean;
}>();
const value = defineModel<string>({ required: true });
const emit = defineEmits<{ (e: 'button-click'): void }>();

// the text ends right before the button, whose width differs by language
const buttonWrap = useTemplateRef<HTMLElement>('buttonWrap');
const buttonSpace = ref('5rem');
watch(buttonWrap, (element, _, onCleanup) => {
    if (!element) return;
    const observer = new ResizeObserver(() => {
        // 4px at the end and 8px between the text and the button
        buttonSpace.value = `${element.offsetWidth + 12}px`;
    });
    observer.observe(element);
    onCleanup(() => observer.disconnect());
});

const input = useTemplateRef<{ inputRef?: HTMLInputElement }>('input');
defineExpose({ focus: () => input.value?.inputRef?.focus() });
</script>
