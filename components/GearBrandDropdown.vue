<template>
    <PrimeAutoComplete
        :modelValue="inputValue"
        :suggestions="suggestions"
        optionLabel="label"
        :optionDisabled="(option: BrandOption) => !option.value"
        dropdown
        dropdownClass="gear-brand-dropdown__trigger"
        :inputProps="{ maxlength: constants.LIMIT.maxNameLength }"
        :virtualScrollerOptions="{ itemSize: 40, autoSize: true }"
        @update:modelValue="onModelUpdate"
        @complete="onSearch"
        @blur="onBlur"
    >
        <template #option="{ option }">
            <div
                class="flex align-items-center justify-content-between gap-2 w-full"
            >
                <span class="text-ellipsis">{{ option.label }}</span>
                <span
                    v-if="option.isCustom"
                    class="text-xs text-color-secondary flex-shrink-0"
                >
                    {{ $t('LABEL_CUSTOM_BRAND') }}
                </span>
            </div>
        </template>
    </PrimeAutoComplete>
</template>

<script setup lang="ts">
import type { AutoCompleteCompleteEvent } from 'primevue/autocomplete';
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
const userGearsStore = useUserGearsStore();
const { gears } = storeToRefs(userGearsStore);
const i18n = useI18n();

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

const suggestions = ref<BrandOption[]>([]);

const resolveDisplayLabel = (brandValue: string | undefined): string => {
    if (!brandValue) {
        return '';
    }
    return constants.GEAR_BRANDS[brandValue]?.name ?? brandValue;
};

const inputValue = ref<string>(resolveDisplayLabel(value.value));

// Sync external model changes (e.g. when dialog opens/resets) without clobbering mid-typing text.
watch(value, (nextValue) => {
    const currentResolved =
        constants.resolveGearBrandKey(inputValue.value) ??
        (inputValue.value.trim() || undefined);
    if (currentResolved !== nextValue) {
        inputValue.value = resolveDisplayLabel(nextValue);
    }
});

const onModelUpdate = (next: string | BrandOption | null | undefined) => {
    if (next && typeof next === 'object') {
        if (next.value) {
            inputValue.value = next.label;
            value.value = next.value;
        }
        return;
    }

    const text = typeof next === 'string' ? next : '';
    inputValue.value = text;
    const trimmed = text.trim();
    if (!trimmed) {
        value.value = undefined;
        return;
    }
    value.value = constants.resolveGearBrandKey(trimmed) ?? trimmed;
};

const onBlur = () => {
    const trimmed = inputValue.value.trim();
    if (!trimmed) {
        inputValue.value = '';
        value.value = undefined;
        return;
    }
    const matchedKey = constants.resolveGearBrandKey(trimmed);
    const matchedBrand = matchedKey
        ? constants.GEAR_BRANDS[matchedKey]
        : undefined;
    if (matchedKey && matchedBrand) {
        inputValue.value = matchedBrand.name;
        value.value = matchedKey;
    } else {
        inputValue.value = trimmed;
        value.value = trimmed;
    }
};

const onSearch = (event: AutoCompleteCompleteEvent) => {
    const query = event.query.trim();
    if (!query) {
        suggestions.value = allBrowseOptions.value;
        return;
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

    suggestions.value = [...prefixMatches, ...containsMatches];
};
</script>

<style lang="scss">
.gear-brand-dropdown__trigger.p-button {
    background: var(--surface-0);
    color: var(--text-color-secondary);
    border-color: var(--surface-300);
    border-left: 0;

    &:enabled:hover {
        background: var(--surface-100);
        color: var(--text-color);
        border-color: var(--surface-400);
    }

    &:enabled:active {
        background: var(--surface-200);
        color: var(--text-color);
        border-color: var(--surface-400);
    }
}
</style>
