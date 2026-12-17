<template>
    <UInputMenu
        :model-value="inputValue as any"
        mode="autocomplete"
        :items="suggestions"
        label-key="label"
        :ignore-filter="true"
        :open-on-click="true"
        :open-on-focus="true"
        :maxlength="constants.LIMIT.maxNameLength"
        class="w-full"
        @update:model-value="onModelUpdate"
        @blur="onBlur"
    >
        <template #item="{ item }">
            <div class="flex items-center justify-between gap-2 w-full">
                <span class="text-ellipsis">{{ item.label }}</span>
                <span
                    v-if="item.isCustom"
                    class="text-xs text-muted-color shrink-0"
                >
                    {{ $t('LABEL_CUSTOM_BRAND') }}
                </span>
            </div>
        </template>
    </UInputMenu>
</template>

<script setup lang="ts">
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

const suggestions = computed<BrandOption[]>(() => {
    const query = inputValue.value.trim();
    if (!query) {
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

    return [...prefixMatches, ...containsMatches];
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
</script>
