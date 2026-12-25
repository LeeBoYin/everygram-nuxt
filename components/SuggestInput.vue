<!-- Free text input that suggests values used before -->
<template>
    <div ref="rootRef" class="relative w-full">
        <UInput
            v-model="value"
            :maxlength="maxlength"
            autocomplete="off"
            role="combobox"
            aria-autocomplete="list"
            :aria-expanded="isListVisible"
            class="w-full"
            @focus="onFocus"
            @blur="closeOnBlur"
            @input="onInput"
            @keydown="onKeydown"
        />
        <component :is="sheet ? FieldSheet : 'div'" v-if="isListVisible">
            <div
                ref="listRef"
                role="listbox"
                tabindex="-1"
                :style="{ maxHeight: listMaxHeight }"
                :class="[
                    'overflow-y-auto flex flex-col gap-0.5',
                    sheet
                        ? 'min-h-0 overscroll-contain'
                        : 'absolute left-0 right-0 z-50 mt-1.5 bg-surface-overlay shadow-lg rounded-xl ring-1 ring-surface-border p-1.5',
                ]"
            >
                <button
                    v-for="(suggestion, index) in visibleSuggestions"
                    :key="suggestion"
                    type="button"
                    role="option"
                    tabindex="-1"
                    :aria-selected="isSelected(suggestion)"
                    :class="[
                        'flex items-center justify-between gap-2 w-full px-3 py-2.5 rounded-lg text-left text-base text-color shrink-0 transition-colors cursor-pointer',
                        highlightedIndex === index
                            ? 'bg-eg-brown-200/55 dark:bg-surface-hover'
                            : isSelected(suggestion)
                              ? 'bg-eg-brown-100 dark:bg-surface-subtle font-medium'
                              : 'hover:bg-eg-brown-200/55 dark:hover:bg-surface-hover',
                    ]"
                    @mouseenter="highlightedIndex = index"
                    @mousedown.prevent
                    @click="select(suggestion)"
                >
                    <span class="truncate">{{ suggestion }}</span>
                    <UIcon
                        v-if="isSelected(suggestion)"
                        name="i-material-symbols-light-check-rounded"
                        class="size-6 shrink-0 text-eg-brown-600 dark:text-[#c4b299]"
                    />
                </button>
            </div>
        </component>
    </div>
</template>

<script setup lang="ts">
import FieldSheet from '~/components/FieldSheet.vue';
const value = defineModel<string>({ required: true });
const props = defineProps<{
    suggestions: string[];
    maxlength?: number;
    /** Shows the list in the sheet of a mobile `FormPanel` */
    sheet?: boolean;
}>();

const emit = defineEmits<{ pick: [] }>();

const { isOpen, open, close, closeOnBlur, getMaxHeight } = useFieldList(
    () => props.sheet,
);
const listRef = ref<HTMLElement | null>(null);
const rootRef = ref<HTMLElement | null>(null);
// a sheet has its own height
const listMaxHeight = computed(() =>
    !props.sheet && isOpen.value && rootRef.value
        ? getMaxHeight(rootRef.value, 224)
        : undefined,
);
const highlightedIndex = ref(-1);
// everything is listed until something is typed
const isFiltering = ref(false);
const query = computed(() => value.value.trim().toLowerCase());
const isSelected = (suggestion: string) =>
    suggestion.toLowerCase() === query.value;
const visibleSuggestions = computed(() =>
    isFiltering.value
        ? props.suggestions.filter((suggestion) =>
              suggestion.toLowerCase().includes(query.value),
          )
        : props.suggestions,
);
const isListVisible = computed(
    () => isOpen.value && visibleSuggestions.value.length > 0,
);

const select = (suggestion: string) => {
    value.value = suggestion;
    close();
    emit('pick');
};

const onFocus = () => {
    isFiltering.value = false;
    highlightedIndex.value = -1;
    open();
};
const onInput = () => {
    isFiltering.value = true;
    highlightedIndex.value = -1;
    open();
};

const moveHighlight = async (delta: 1 | -1) => {
    const { length } = visibleSuggestions.value;
    if (!length) return;
    open();
    highlightedIndex.value =
        highlightedIndex.value < 0 && delta < 0
            ? length - 1
            : (highlightedIndex.value + delta + length) % length;
    await nextTick();
    listRef.value?.children[highlightedIndex.value]?.scrollIntoView({
        block: 'nearest',
    });
};
const onKeydown = (event: KeyboardEvent) => {
    // the keys choose characters while typing Chinese or Japanese
    if (event.isComposing) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        moveHighlight(event.key === 'ArrowDown' ? 1 : -1);
    } else if (!isListVisible.value) {
        return;
    } else if (event.key === 'Enter') {
        const suggestion = visibleSuggestions.value[highlightedIndex.value];
        if (suggestion === undefined) return;
        event.preventDefault();
        select(suggestion);
    } else if (event.key === 'Escape') {
        event.stopPropagation(); // close the list only
        close();
    }
};
</script>
