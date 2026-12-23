<!--
    Choice of one option for phones, in the sheet of a `FormPanel`. It is a text
    field without a keyboard, so it keeps the focus while the sheet is open.
-->
<template>
    <div class="w-full">
        <UInput
            :model-value="selected?.label"
            readonly
            inputmode="none"
            role="combobox"
            aria-haspopup="listbox"
            :aria-expanded="isOpen"
            :placeholder="placeholder"
            class="w-full"
            :ui="{
                base: ['cursor-pointer', hasIcon ? 'ps-12' : ''],
                trailing: 'pointer-events-none',
            }"
            trailing-icon="i-material-symbols-light-keyboard-arrow-down-rounded"
            @focus="open"
            @click="open"
            @blur="closeOnBlur"
            @keydown.enter.space.prevent="isOpen ? close() : open()"
            @keydown.esc="closeOnEscape"
        >
            <template v-if="hasIcon" #leading>
                <slot name="icon" :value="value as T" />
            </template>
        </UInput>
        <FieldSheet v-if="isOpen" has-buttons>
            <div
                role="listbox"
                class="min-h-0 overflow-y-auto overscroll-contain flex flex-col gap-0.5 pb-2"
            >
                <button
                    v-for="option in options"
                    :key="option.value"
                    type="button"
                    role="option"
                    tabindex="-1"
                    :aria-selected="option.value === value"
                    :class="[
                        'flex items-center justify-between w-full px-3 py-2 rounded-lg text-left text-base text-color cursor-pointer',
                        option.value === value
                            ? 'bg-eg-brown-100 dark:bg-surface-subtle font-medium'
                            : '',
                    ]"
                    @click="select(option.value)"
                >
                    <slot name="option" :value="option.value">
                        {{ option.label }}
                    </slot>
                    <UIcon
                        v-if="option.value === value"
                        name="i-material-symbols-light-check-rounded"
                        class="size-6 shrink-0 text-eg-brown-600 dark:text-[#c4b299]"
                    />
                </button>
            </div>
        </FieldSheet>
    </div>
</template>

<script setup lang="ts" generic="T extends string">
const value = defineModel<T | undefined>({ required: true });
const props = defineProps<{
    options: { value: T; label: string }[];
    placeholder?: string;
}>();
const slots = defineSlots<{
    /** In front of the chosen one */
    icon?: (props: { value: T }) => unknown;
    option?: (props: { value: T }) => unknown;
}>();
const hasIcon = computed(() => !!slots.icon && !!value.value);

const selected = computed(() =>
    props.options.find((option) => option.value === value.value),
);
const steps = useFieldSteps();
const { isOpen, open, close, closeOnBlur, closeOnEscape } = useFieldList(
    () => true,
);

const select = (newValue: T) => {
    value.value = newValue;
    close();
    steps?.onPicked();
};
</script>
