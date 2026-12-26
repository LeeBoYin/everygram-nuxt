<template>
    <div ref="containerRef" class="relative w-full">
        <UInput
            ref="inputRef"
            v-model="inputText"
            :maxlength="constants.LIMIT.maxNameLength"
            autocomplete="off"
            role="combobox"
            :aria-expanded="isOpen"
            aria-autocomplete="list"
            class="w-full"
            @focus="onFocus"
            @input="onInput"
            @keydown="onKeydown"
            @blur="onBlur"
        >
            <template #trailing>
                <UButton
                    type="button"
                    color="neutral"
                    variant="ghost"
                    size="xs"
                    icon="i-material-symbols-light-keyboard-arrow-down-rounded"
                    aria-label="Toggle brand list"
                    tabindex="-1"
                    @mousedown.prevent
                    @click="toggleOpen"
                />
            </template>
        </UInput>

        <!-- Dropdown menu panel (matches Design System DropdownMenu) -->
        <component
            :is="sheet ? FieldSheet : 'div'"
            v-if="isOpen && suggestions.length > 0"
        >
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
                <template
                    v-for="(option, index) in suggestions"
                    :key="option.value ?? `header-${index}`"
                >
                    <!-- Section label (e.g. Custom Brand) -->
                    <div
                        v-if="option.disabled"
                        class="px-3 pt-2 pb-1 text-xs font-semibold text-color-lighter select-none"
                    >
                        {{ option.label }}
                    </div>
                    <!-- Selectable option -->
                    <button
                        v-else
                        type="button"
                        role="option"
                        tabindex="-1"
                        :aria-selected="value === option.value"
                        :data-brand-index="index"
                        :class="[
                            'flex items-center justify-between gap-2 w-full px-3 py-2.5 rounded-lg text-left text-base transition-colors cursor-pointer',
                            highlightedIndex === index
                                ? 'bg-eg-brown-200/55 dark:bg-surface-hover text-color'
                                : value === option.value
                                  ? 'bg-eg-brown-100 dark:bg-surface-subtle text-color font-medium'
                                  : 'text-color hover:bg-eg-brown-200/55 dark:hover:bg-surface-hover',
                        ]"
                        @mousedown.prevent="selectOption(option)"
                        @mouseenter="highlightedIndex = index"
                    >
                        <span class="truncate">{{ option.label }}</span>
                        <span class="flex items-center gap-2 shrink-0">
                            <span
                                v-if="option.isCustom"
                                class="text-xs text-color-lighter"
                            >
                                {{ $t('LABEL_CUSTOM_BRAND') }}
                            </span>
                            <UIcon
                                v-if="value === option.value"
                                name="i-material-symbols-light-check-rounded"
                                class="size-6 text-eg-brown-600 dark:text-[#c4b299]"
                            />
                        </span>
                    </button>
                </template>
            </div>
        </component>
    </div>
</template>

<script setup lang="ts">
import FieldSheet from '~/components/FieldSheet.vue';
import { uniq as _uniq } from 'lodash-es';

type BrandOption = {
    value: string | null;
    label: string;
    isCustom?: boolean;
    disabled?: boolean;
    searchTerms: string[];
    lowerLabel: string;
};

const value = defineModel<string | undefined>({ required: true });
const props = defineProps<{
    /** Shows the list in the sheet of a mobile `FormPanel` */
    sheet?: boolean;
}>();
const emit = defineEmits<{ pick: [] }>();
const userGearsStore = useUserGearsStore();
const { gears } = storeToRefs(userGearsStore);
const i18n = useI18n();

const containerRef = ref<HTMLElement | null>(null);
const inputRef = ref<{ inputRef?: HTMLInputElement } | null>(null);
const listRef = ref<HTMLElement | null>(null);
const { isOpen, open, closeOnBlur, getMaxHeight } = useFieldList(
    () => props.sheet,
);
// a sheet has its own height
const listMaxHeight = computed(() =>
    !props.sheet && isOpen.value && containerRef.value
        ? getMaxHeight(containerRef.value, 256)
        : undefined,
);
const isFiltering = ref(false);
const highlightedIndex = ref(-1);

const builtInOptions: BrandOption[] = constants.GEAR_BRAND_KEYS.map((key) => {
    const label = constants.GEAR_BRANDS[key]?.name ?? key;
    const rawTerms = constants.getGearBrandSearchTerms(key);
    const searchTerms = _uniq(
        rawTerms
            .flatMap((term) => [
                term.toLowerCase(),
                constants.normalizeBrandForMatch(term),
            ])
            .filter(Boolean),
    );
    return {
        value: key,
        label,
        searchTerms,
        lowerLabel: label.toLowerCase(),
    };
});

const customBrandOptions = computed<BrandOption[]>(() =>
    _uniq(
        gears.value
            .map((gear) => gear.brand?.custom?.trim())
            .filter(
                (custom): custom is string =>
                    !!custom && !constants.resolveGearBrandKey(custom),
            ),
    )
        .sort()
        .map((custom) => {
            const lowerLabel = custom.toLowerCase();
            return {
                value: custom,
                label: custom,
                isCustom: true,
                searchTerms: _uniq(
                    [
                        lowerLabel,
                        constants.normalizeBrandForMatch(custom),
                    ].filter(Boolean),
                ),
                lowerLabel,
            };
        }),
);

const allBrowseOptions = computed<BrandOption[]>(() => [
    ...builtInOptions,
    ...(customBrandOptions.value.length
        ? [
              {
                  label: i18n.t('LABEL_CUSTOM_BRAND'),
                  value: null,
                  disabled: true,
                  searchTerms: [],
                  lowerLabel: '',
              },
              ...customBrandOptions.value,
          ]
        : []),
]);

const resolveDisplayLabel = (brandValue: string | undefined): string => {
    if (!brandValue) return '';
    return constants.GEAR_BRANDS[brandValue]?.name ?? brandValue;
};

const inputText = ref<string>(resolveDisplayLabel(value.value));

watch(value, (nextValue) => {
    const nextLabel = resolveDisplayLabel(nextValue);
    if (!isFiltering.value && inputText.value !== nextLabel) {
        inputText.value = nextLabel;
    }
});

const suggestions = computed<BrandOption[]>(() => {
    const query = inputText.value.trim();
    if (!isFiltering.value || !query) {
        return allBrowseOptions.value;
    }

    const queryLower = query.toLowerCase();
    const queryNormalized = constants.normalizeBrandForMatch(query);
    const searchable = [...builtInOptions, ...customBrandOptions.value];

    const prefixMatches: BrandOption[] = [];
    const containsMatches: BrandOption[] = [];

    for (const option of searchable) {
        const isPrefix = option.searchTerms.some(
            (term) =>
                term.startsWith(queryLower) ||
                (queryNormalized.length > 0 &&
                    term.startsWith(queryNormalized)),
        );
        if (isPrefix) {
            prefixMatches.push(option);
            continue;
        }
        const isContains = option.searchTerms.some(
            (term) =>
                term.includes(queryLower) ||
                (queryNormalized.length > 0 && term.includes(queryNormalized)),
        );
        if (isContains) {
            containsMatches.push(option);
        }
    }

    const matches = [...prefixMatches, ...containsMatches];

    const matchesExistingBuiltIn = !!constants.resolveGearBrandKey(query);
    const matchesExistingCustom = customBrandOptions.value.some(
        (opt) =>
            opt.lowerLabel === queryLower ||
            (queryNormalized.length > 0 &&
                constants.normalizeBrandForMatch(opt.label) ===
                    queryNormalized),
    );

    if (!matchesExistingBuiltIn && !matchesExistingCustom) {
        matches.push({
            value: query,
            label: query,
            isCustom: true,
            searchTerms: [queryLower],
            lowerLabel: queryLower,
        });
    }

    return matches;
});

const commitTextValue = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) {
        inputText.value = '';
        value.value = undefined;
        return;
    }
    const matchedKey = constants.resolveGearBrandKey(trimmed);
    const matchedBrand = matchedKey
        ? constants.GEAR_BRANDS[matchedKey]
        : undefined;
    if (matchedKey && matchedBrand) {
        inputText.value = matchedBrand.name;
        value.value = matchedKey;
    } else {
        inputText.value = trimmed;
        value.value = trimmed;
    }
};

const selectOption = (option: BrandOption) => {
    if (!option.value || option.disabled) return;
    isFiltering.value = false;
    inputText.value = option.label;
    value.value = option.value;
    isOpen.value = false;
    highlightedIndex.value = -1;
    emit('pick');
};

const clearSelection = () => {
    isFiltering.value = false;
    inputText.value = '';
    value.value = undefined;
    isOpen.value = true;
    highlightedIndex.value = -1;
    inputRef.value?.inputRef?.focus();
};

const toggleOpen = () => {
    if (isOpen.value) {
        isOpen.value = false;
    } else {
        isFiltering.value = false;
        isOpen.value = true;
        inputRef.value?.inputRef?.focus();
    }
};

const onFocus = () => {
    isFiltering.value = false;
    open();
};

const onInput = () => {
    isFiltering.value = true;
    isOpen.value = true;
    highlightedIndex.value = -1;
    const trimmed = inputText.value.trim();
    value.value = trimmed
        ? (constants.resolveGearBrandKey(trimmed) ?? trimmed)
        : undefined;
};

const onBlur = (event: FocusEvent) => {
    closeOnBlur(event);
    isFiltering.value = false;
    highlightedIndex.value = -1;
    commitTextValue(inputText.value);
};

const scrollHighlightedIntoView = () => {
    nextTick(() => {
        const el = listRef.value?.querySelector(
            `[data-brand-index="${highlightedIndex.value}"]`,
        );
        el?.scrollIntoView({ block: 'nearest' });
    });
};

const moveHighlight = (delta: 1 | -1) => {
    const list = suggestions.value;
    if (!list.length) return;
    let next = highlightedIndex.value;
    for (let i = 0; i < list.length; i++) {
        next = (next + delta + list.length) % list.length;
        const item = list[next];
        if (item && !item.disabled) {
            highlightedIndex.value = next;
            scrollHighlightedIntoView();
            return;
        }
    }
};

const onKeydown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (!isOpen.value) isOpen.value = true;
        moveHighlight(1);
    } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (!isOpen.value) isOpen.value = true;
        moveHighlight(-1);
    } else if (e.key === 'Enter' && isOpen.value) {
        const opt = suggestions.value[highlightedIndex.value];
        if (opt && !opt.disabled) {
            e.preventDefault();
            selectOption(opt);
        } else {
            isOpen.value = false;
        }
    } else if (e.key === 'Escape' && isOpen.value) {
        e.stopPropagation();
        isOpen.value = false;
    }
};
</script>
