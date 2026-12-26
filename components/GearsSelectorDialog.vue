<!-- Picks gears of the library: a wide dialog on desktop, a sheet on mobile -->
<template>
    <FormPanel
        ref="panel"
        :open="isOpen"
        is-dialog
        is-large
        :title="dialogTitle || $t('ACTION_SELECT_GEARS')"
        @ready="focusSearch"
        @close="requestClose"
    >
        <template #mobile-left>
            <UButton
                color="neutral"
                variant="ghost"
                :label="$t('ACTION_CANCEL')"
                @click="requestClose"
            />
        </template>
        <template v-if="gears.length" #mobile-right>
            <UButton
                color="secondary"
                variant="ghost"
                class="-mr-4 font-semibold"
                :label="$t('ACTION_ADD_SELECTED')"
                :disabled="!selectedGears.length"
                @click="onSubmit"
            />
        </template>

        <template v-if="gears.length" #toolbar>
            <div
                ref="toolbar"
                class="flex flex-col gap-2.5 max-lg:pt-3 px-4 pb-3 lg:px-0"
            >
                <SearchTextInput
                    v-model="searchText"
                    @update:model-value="scrollToTop"
                />
                <GearCategoryFilter
                    :options="categoryOptions"
                    :selected="selectedCategories"
                    @toggle="onToggleCategory"
                    @clear="onClearCategories"
                />
            </div>
        </template>

        <EmptyState
            v-if="!gears.length"
            :title="$t('INFO_NO_GEARS_TO_SELECT')"
            :description="noGearHint"
            image-src="/image/empty-gear.webp"
        >
            <template #actions>
                <NuxtLink to="/gears">
                    <UButton
                        color="neutral"
                        variant="outline"
                        trailing
                        icon="i-material-symbols-light-arrow-forward-rounded"
                        :label="$t('ACTION_CREATE_GEAR_IN_GEARS')"
                    />
                </NuxtLink>
            </template>
        </EmptyState>
        <div
            v-else-if="!groups.length"
            class="flex flex-col items-center gap-3 px-4 py-16 text-center text-color-light"
        >
            {{ $t('INFO_NO_GEARS_FOUND') }}
            <UButton
                v-if="selectedCategories.length"
                color="neutral"
                variant="outline"
                :label="$t('ACTION_CLEAR_FILTER')"
                @click="onClearCategories"
            />
        </div>
        <!-- scrolling the gears closes the keyboard -->
        <div
            v-else
            class="flex flex-col gap-5 lg:gap-6"
            @touchmove.passive="closeKeyboard"
        >
            <section v-for="group in groups" :key="group.category">
                <div class="flex items-center gap-2 lg:gap-3 h-9 mb-2 lg:mb-3">
                    <h3 class="min-w-0 flex">
                        <GearCategorySelectAll
                            :category="group.category"
                            :selected="
                                group.selectable.length > 0 &&
                                isAllSelected(group.selectable)
                            "
                            :disabled="!group.selectable.length"
                            @click="toggleAll(group.selectable)"
                        />
                    </h3>
                    <span
                        class="shrink-0 text-xs lg:text-sm text-color-lighter tabular-nums"
                    >
                        ({{ group.gears.length }})
                    </span>
                </div>
                <GearCardList :gears="group.gears" min-card-width="20rem">
                    <template #gear-card="{ gear }">
                        <GearCardSm
                            :gear="gear"
                            :selected="selectedIds.has(gear.id)"
                            :disabled="getIsDisabled?.(gear)"
                            :hint="getGearHint?.(gear)"
                            @toggle="toggleGear(gear)"
                        />
                    </template>
                </GearCardList>
            </section>
        </div>

        <template v-if="gears.length" #footer>
            <div class="mr-auto flex items-center gap-3">
                <UButton
                    v-if="selectableGears.length"
                    color="neutral"
                    variant="ghost"
                    class="-ml-4"
                    :label="selectAllLabel"
                    @click="toggleAll(selectableGears)"
                />
                <span class="text-base text-color tabular-nums">
                    {{ summary }}
                </span>
            </div>
            <UButton
                color="secondary"
                :label="actionLabel || $t('ACTION_ADD')"
                :disabled="!selectedGears.length"
                @click="onSubmit"
            />
        </template>
        <template v-if="gears.length" #mobile-bottom>
            <div class="flex items-center justify-between gap-3 min-h-10">
                <UButton
                    v-if="selectableGears.length"
                    color="neutral"
                    variant="ghost"
                    class="-ml-4"
                    :label="selectAllLabel"
                    @click="toggleAll(selectableGears)"
                />
                <span class="ml-auto text-base text-color tabular-nums">
                    {{ summary }}
                </span>
            </div>
        </template>
    </FormPanel>
</template>

<script setup lang="ts">
import { sortBy as _sortBy, sumBy as _sumBy } from 'lodash-es';
import { toSearchText } from '~/utils/search-text';

const props = defineProps<{
    isOpen: boolean;
    /** Which gears are picked: only the worn ones have a remembered filter */
    section: TripGearType;
    dialogTitle?: string;
    actionLabel?: string;
    noGearHint?: string;
    getIsDisabled?: (gear: Gear) => boolean;
    getGearHint?: (gear: Gear) => string;
}>();
const emit = defineEmits<{
    complete: [selectedGears: TripGear[]];
    cancel: [];
}>();

const { t } = useI18n();
const { formatWeight, formatBrand } = useLangUtils();
const { isLargeScreen } = useDeviceMeta();
const { categoryKeys } = useGearCategoryList();
const { visibleGears } = storeToRefs(useUserGearsStore());

const gears = computed<Gear[]>(() =>
    _sortBy(visibleGears.value, (gear) => -gear.weight),
);

const searchText = ref('');
const {
    options: categoryOptions,
    selected: selectedCategories,
    load: loadCategories,
    toggle: toggleCategory,
    clear: clearCategories,
    getCategory,
    isShown: isInCategories,
} = useGearCategoryFilter(
    () => props.section,
    () => visibleGears.value,
);
const shownGears = computed(() => {
    const query = toSearchText(searchText.value.trim());
    return gears.value.filter(
        (gear) =>
            isInCategories(gear) &&
            (!query ||
                toSearchText(gear.name).includes(query) ||
                (gear.brand &&
                    toSearchText(formatBrand(gear.brand)).includes(query))),
    );
});
const getSelectable = (list: Gear[]) =>
    list.filter((gear) => !props.getIsDisabled?.(gear));
const selectableGears = computed(() => getSelectable(shownGears.value));
const groups = computed(() =>
    categoryKeys.value
        .map((category) => {
            const list = shownGears.value.filter(
                (gear) => getCategory(gear) === category,
            );
            return { category, gears: list, selectable: getSelectable(list) };
        })
        .filter((group) => group.gears.length),
);

// gears that are filtered out stay selected
const selectedIds = ref(new Set<string>());
const selectedGears = computed(() =>
    getSelectable(gears.value).filter((gear) => selectedIds.value.has(gear.id)),
);
const toggleGear = (gear: Gear) => {
    if (!selectedIds.value.delete(gear.id)) selectedIds.value.add(gear.id);
};
const isAllSelected = (list: Gear[]) =>
    list.every((gear) => selectedIds.value.has(gear.id));
const toggleAll = (list: Gear[]) => {
    const isDeselecting = isAllSelected(list);
    for (const gear of list) {
        if (isDeselecting) selectedIds.value.delete(gear.id);
        else selectedIds.value.add(gear.id);
    }
};
const selectAllLabel = computed(() =>
    isAllSelected(selectableGears.value)
        ? t('ACTION_DESELECT_SHOWN')
        : t('ACTION_SELECT_ALL_NUM', { num: selectableGears.value.length }),
);
const summary = computed(() => {
    const num = selectedGears.value.length;
    const weight = _sumBy(selectedGears.value, (gear) => +gear.weight || 0);
    return `${t('INFO_SELECTED_GEAR_NUM', { num }, num)} · ${formatWeight(weight)}`;
});

const panel = useTemplateRef<{ scrollToTop: () => void }>('panel');
const toolbar = useTemplateRef<HTMLElement>('toolbar');
const scrollToTop = () => panel.value?.scrollToTop();
const onToggleCategory = (category: GearCategory) => {
    toggleCategory(category);
    scrollToTop();
};
const onClearCategories = () => {
    clearCategories();
    scrollToTop();
};
// on mobile it would open the keyboard over the gears
const focusSearch = () => {
    if (isLargeScreen.value) toolbar.value?.querySelector('input')?.focus();
};
const closeKeyboard = () => {
    const field = document.activeElement;
    if (field instanceof HTMLInputElement) field.blur();
};

watch(
    () => props.isOpen,
    (isOpen) => {
        if (!isOpen) return;
        selectedIds.value.clear();
        searchText.value = '';
        loadCategories();
    },
);

// what was picked is not in the trip yet
const { confirmLeave } = useUnsavedGuard({
    isActive: () => props.isOpen,
    isDirty: () => props.isOpen && selectedIds.value.size > 0,
});
const requestClose = () => confirmLeave(() => emit('cancel'));

const onSubmit = () => {
    emit(
        'complete',
        selectedGears.value.map(
            (gear) => ({ id: gear.id, quantity: 1 }) as TripGear,
        ),
    );
};
</script>
