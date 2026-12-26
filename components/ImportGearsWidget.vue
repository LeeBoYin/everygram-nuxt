<!-- Picks which of the gears read from a file or another service to import -->
<template>
    <div>
        <div class="px-1 pt-1 pb-4 flex flex-col gap-1">
            <h1 class="text-2xl font-bold text-color tracking-tight">
                {{ $t('ACTION_SELECT_GEARS_TO_IMPORT') }}
            </h1>
            <p
                v-if="$slots.message && (isLoading || importableGears.length)"
                class="text-base text-color-light"
            >
                <slot name="message" />
            </p>
        </div>
        <!-- e.g. what could not be read -->
        <slot name="notice" />
        <GearCardList v-if="isLoading" :gears="fakeGears">
            <template #gear-card>
                <GearCardHorizontalSkeleton />
            </template>
        </GearCardList>
        <template v-else-if="allGears.length">
            <div
                v-if="allGears.length > limit"
                class="mb-4 rounded-xl p-4 bg-error/10 flex items-start gap-2 text-sm leading-relaxed text-color"
            >
                <UIcon
                    name="i-material-symbols-light-error-outline-rounded"
                    class="size-6 shrink-0 text-danger"
                />
                <p>{{ $t('INFO_IMPORT_OVER_LIMIT', { max: limit }) }}</p>
            </div>
            <div class="flex flex-col gap-5 lg:gap-6">
                <!-- gears of the library which would be changed -->
                <section v-if="updates?.length" class="mt-2 lg:mt-4">
                    <h2 :class="[headingClass, 'mb-2 lg:mb-3']">
                        {{ $t('LABEL_GEARS_TO_UPDATE') }}
                        <span :class="countClass">({{ updates.length }})</span>
                    </h2>
                    <GearCardList :gears="updateGears">
                        <template #gear-card="{ gear }">
                            <ImportUpdateCard
                                :gear="gear"
                                :changes="changesById.get(gear.id) ?? []"
                                :selected="selectedIds.has(gear.id)"
                                @toggle="toggleAll([gear])"
                            />
                        </template>
                    </GearCardList>
                </section>
                <h2
                    v-if="updates && newGears.length"
                    :class="[headingClass, 'mt-4 lg:mt-6 -mb-2 lg:-mb-3']"
                >
                    {{ $t('LABEL_GEARS_TO_CREATE') }}
                    <span :class="countClass">({{ newGears.length }})</span>
                </h2>
                <section v-for="group in groups" :key="group.key">
                    <div
                        class="flex items-center gap-2 lg:gap-3 h-9 mb-2 lg:mb-3 px-1"
                    >
                        <h2 class="min-w-0 flex">
                            <GearCategorySelectAll
                                v-if="group.category"
                                :category="group.category"
                                :selected="isAllSelected(group.gears)"
                                @click="toggleAll(group.gears)"
                            />
                            <span
                                v-else
                                class="text-base lg:text-lg font-semibold text-color"
                            >
                                {{ $t('INFO_GEAR_ARCHIVED') }}
                            </span>
                        </h2>
                        <span :class="countClass">
                            ({{ group.gears.length }})
                        </span>
                    </div>
                    <GearCardList :gears="group.gears">
                        <template #gear-card="{ gear }">
                            <GearCardHorizontalSelectable
                                :gear="gear"
                                :selected="selectedIds.has(gear.id)"
                                @toggle="toggleAll([gear])"
                            >
                                <template #info-left>
                                    <GearInfos
                                        :gear="gear"
                                        :infos="['weight']"
                                    />
                                </template>
                                <template #info-right>
                                    <GearInfos
                                        :gear="gear"
                                        :infos="['price']"
                                        class="text-color-lighter"
                                    />
                                </template>
                            </GearCardHorizontalSelectable>
                        </template>
                    </GearCardList>
                </section>
            </div>
            <!-- stays above the bottom edge while scrolling -->
            <div
                :class="[
                    'import-gears-actions sticky z-10 bottom-0 mt-5 lg:mt-6 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] flex items-center justify-between gap-3',
                    { 'import-gears-actions--floating': isFloating },
                ]"
            >
                <UButton
                    color="neutral"
                    variant="ghost"
                    class="-ml-3"
                    :label="
                        isFull
                            ? $t('ACTION_DESELECT_SHOWN')
                            : $t('ACTION_SELECT_ALL_NUM', { num: maxSelected })
                    "
                    @click="toggleEverything"
                />
                <UButton
                    color="secondary"
                    icon="i-material-symbols-light-download-rounded"
                    :label="
                        $t(
                            'ACTION_IMPORT_SELECTED_NUM',
                            { num: selectedCount },
                            selectedCount,
                        )
                    "
                    :loading="isImporting"
                    :disabled="!selectedCount || isImporting"
                    @click="onImport"
                />
            </div>
            <!-- in view once the actions are at their place below the gears -->
            <div ref="actionsEnd" class="h-px -mt-px" />
        </template>
        <EmptyState
            v-else
            :title="errorMessage || emptyTitle"
            :description="errorMessage ? undefined : emptyDescription"
            :image-src="
                (!errorMessage && emptyImageSrc) || '/image/empty-archived.webp'
            "
        >
            <template v-if="$slots['empty-actions']" #actions>
                <slot name="empty-actions" />
            </template>
        </EmptyState>
    </div>
</template>

<script lang="ts" setup>
const props = defineProps<{
    isLoading: boolean;
    /** Shown instead of the gears */
    errorMessage?: string;
    /** New gears */
    importableGears: Gear[];
    /**
     * Gears of the library to change. `gear` is what it becomes, under its own
     * id. Left out if the source can only add gears.
     */
    updates?: {
        gear: Gear;
        changes: { label: string; from: string; to: string }[];
        gearData: EditingGear;
    }[];
    emptyTitle: string;
    emptyDescription?: string;
    emptyImageSrc?: string;
}>();

const emit = defineEmits<{
    complete: [num: number];
}>();

const i18n = useI18n();
const { errorToast: showErrorToast, offlineToast } = useAppToast();
const { showStatus } = useStatusChip();
const userGearsStore = useUserGearsStore();
const { errorToast } = useErrorToast();
const { categoryKeys } = useGearCategoryList();

const headingClass =
    'flex items-baseline gap-2 px-1 text-lg lg:text-xl font-bold text-color';
const countClass =
    'shrink-0 text-xs lg:text-sm font-normal text-color-lighter tabular-nums';
const limit = constants.LIMIT.importLimit;

const fakeGears = Array.from({ length: 10 }, () =>
    dataUtils.convertedEditingGearToTempGear({}),
);

const getCategory = ({ category }: Gear): GearCategory =>
    categoryKeys.value.includes(category) ? category : 'others';
/** In the order of the categories, without sections for them */
const updateGears = computed(() => {
    const order = (gear: Gear) => categoryKeys.value.indexOf(getCategory(gear));
    return (props.updates ?? [])
        .map(({ gear }) => gear)
        .sort((a, b) => order(a) - order(b));
});
const changesById = computed(
    () =>
        new Map(
            (props.updates ?? []).map(({ gear, changes }) => [
                gear.id,
                changes,
            ]),
        ),
);

/** New gears by category, then the archived ones */
const groups = computed(() => {
    const inUse = props.importableGears.filter((gear) => !gear.isArchived);
    const archived = props.importableGears.filter((gear) => gear.isArchived);
    return [
        ...categoryKeys.value.map((category) => ({
            key: category as string,
            category: category as GearCategory | undefined,
            gears: inUse.filter((gear) => getCategory(gear) === category),
        })),
        { key: 'archived', category: undefined, gears: archived },
    ].filter(({ gears }) => gears.length);
});
const newGears = computed(() => groups.value.flatMap(({ gears }) => gears));
/** In the order they are shown */
const allGears = computed(() => [...updateGears.value, ...newGears.value]);

const isImporting = ref(false);
const selectedIds = ref(new Set<string>());
const selectedCount = computed(() => selectedIds.value.size);
/** How many can be imported at once */
const maxSelected = computed(() => Math.min(allGears.value.length, limit));
const isFull = computed(() => selectedCount.value >= maxSelected.value);
const isAllSelected = (gears: Gear[]) =>
    gears.every(({ id }) => selectedIds.value.has(id));
const select = (gears: Gear[]) => {
    const rest = gears.filter(({ id }) => !selectedIds.value.has(id));
    const added = rest.slice(0, limit - selectedCount.value);
    for (const { id } of added) selectedIds.value.add(id);
    return rest.length - added.length;
};
const deselect = (gears: Gear[]) => {
    for (const { id } of gears) selectedIds.value.delete(id);
};
const toggleAll = (gears: Gear[]) => {
    const isAtLimit = selectedCount.value >= limit;
    const hasSelected = gears.some(({ id }) => selectedIds.value.has(id));
    // at the limit, a group which is partly selected can still be cleared
    if (isAllSelected(gears) || (isAtLimit && hasSelected)) {
        deselect(gears);
    } else if (select(gears)) {
        showErrorToast(i18n.t('ERROR_IMPORT_LIMIT', { max: limit }));
    }
};
const toggleEverything = () => {
    if (isFull.value) selectedIds.value = new Set();
    else select(allGears.value);
};

// everything is selected at first, as far as the limit allows
watch(
    [() => props.importableGears, () => props.updates],
    () => {
        selectedIds.value = new Set(
            allGears.value.slice(0, limit).map(({ id }) => id),
        );
    },
    { immediate: true },
);

/** What the new gears are saved as, by the id they have here */
const newIds = new Map<string, string>();
const onImport = async () => {
    const isSelected = ({ id }: Gear) => selectedIds.value.has(id);
    const creates = newGears.value
        .filter(isSelected)
        .map(({ id, ...gearData }) => {
            // kept, in case it was saved although this device heard of an error
            if (!newIds.has(id)) newIds.set(id, userGearsStore.createGearId());
            return { id: newIds.get(id)!, gearData };
        });
    const updates = (props.updates ?? [])
        .filter(({ gear }) => isSelected(gear))
        .map(({ gear, gearData }) => ({ id: gear.id, gearData }));
    const num = creates.length + updates.length;
    if (!num) return;
    // saving would wait until the connection is back
    if (!navigator.onLine) {
        offlineToast();
        return;
    }

    try {
        isImporting.value = true;
        await userGearsStore.importGears({ creates, updates });
        showStatus(
            updates.length
                ? i18n.t('FEEDBACK_GEARS_IMPORTED_AND_UPDATED', {
                      updated: updates.length,
                      created: creates.length,
                  })
                : i18n.t('FEEDBACK_GEARS_IMPORTED', { num }, num),
        );
        emit('complete', num);
    } catch (error) {
        errorToast('Failed to import gears', error);
    } finally {
        isImporting.value = false;
    }
};

// no line above the actions when there is nothing scrolled behind them
const actionsEnd = useTemplateRef<HTMLElement>('actionsEnd');
const isFloating = ref(false);
watch(actionsEnd, (element, _, onCleanup) => {
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
        isFloating.value = !entry!.isIntersecting;
    });
    observer.observe(element);
    onCleanup(() => observer.disconnect());
});
</script>

<style scoped>
/* The background and the line reach both edges of the screen, outside of the
   column of the page. An outset border image never makes the page scroll
   sideways. */
.import-gears-actions {
    border-image: linear-gradient(
            var(--line-color, var(--surface-ground)) 1px,
            var(--surface-ground) 1px
        )
        fill 0 / 0 / 0 100vw;
}

.import-gears-actions--floating {
    --line-color: var(--surface-border);
}
</style>
