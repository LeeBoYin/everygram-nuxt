<!-- Free text input that suggests values used before -->
<template>
    <div class="relative w-full">
        <UInput
            v-model="value"
            :maxlength="maxlength"
            autocomplete="off"
            role="combobox"
            aria-autocomplete="list"
            :aria-expanded="isListVisible"
            class="w-full"
            @focus="isOpen = true"
            @blur="isOpen = false"
            @input="isOpen = true"
            @keydown.esc="onEscape"
        />
        <div
            v-if="isListVisible"
            role="listbox"
            class="absolute left-0 right-0 z-50 mt-1.5 max-h-56 overflow-y-auto bg-surface-overlay shadow-lg rounded-xl ring-1 ring-surface-border p-1.5 flex flex-col gap-0.5"
        >
            <button
                v-for="suggestion in visibleSuggestions"
                :key="suggestion"
                type="button"
                role="option"
                tabindex="-1"
                :aria-selected="false"
                class="w-full px-3 py-2.5 rounded-lg text-left text-base text-color truncate shrink-0 transition-colors cursor-pointer hover:bg-eg-brown-200/55 dark:hover:bg-surface-hover"
                @mousedown.prevent
                @click="select(suggestion)"
            >
                {{ suggestion }}
            </button>
        </div>
    </div>
</template>

<script setup lang="ts">
const value = defineModel<string>({ required: true });
const props = defineProps<{
    suggestions: string[];
    maxlength?: number;
}>();

const isOpen = ref(false);
const visibleSuggestions = computed(() => {
    const query = value.value.trim().toLowerCase();
    return props.suggestions.filter((suggestion) => {
        const text = suggestion.toLowerCase();
        return text !== query && text.includes(query);
    });
});
const isListVisible = computed(
    () => isOpen.value && visibleSuggestions.value.length > 0,
);

const select = (suggestion: string) => {
    value.value = suggestion;
    isOpen.value = false;
};

const onEscape = (event: KeyboardEvent) => {
    if (!isListVisible.value) return;
    event.stopPropagation(); // close the list only
    isOpen.value = false;
};
</script>
