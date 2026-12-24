<!-- Picks which of the gears read from a file or another service to import -->
<template>
    <div>
        <div class="px-1 pt-1 pb-4 flex flex-col gap-1">
            <h1 class="text-2xl font-bold text-color tracking-tight">
                {{ $t('ACTION_SELECT_GEARS_TO_IMPORT') }}
            </h1>
            <p
                v-if="isLoading || importableGears.length"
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
        <template v-else-if="importableGears.length">
            <div class="flex flex-col gap-5 lg:gap-6">
                <section v-for="group in groups" :key="group.category">
                    <div
                        class="flex items-center gap-2 lg:gap-3 h-9 mb-2 lg:mb-3 px-1"
                    >
                        <h2 class="min-w-0 flex">
                            <GearCategorySelectAll
                                :category="group.category"
                                :selected="isAllSelected(group.gears)"
                                @click="toggleAll(group.gears)"
                            />
                        </h2>
                        <span
                            class="shrink-0 text-xs lg:text-sm text-color-lighter tabular-nums"
                        >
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
                        isAllSelected(importableGears)
                            ? $t('ACTION_DESELECT_SHOWN')
                            : $t('ACTION_SELECT_ALL_NUM', {
                                  num: importableGears.length,
                              })
                    "
                    @click="toggleAll(importableGears)"
                />
                <UButton
                    color="secondary"
                    icon="i-material-symbols-light-download-rounded"
                    :label="
                        $t(
                            'ACTION_IMPORT_SELECTED_NUM',
                            { num: selectedGears.length },
                            selectedGears.length,
                        )
                    "
                    :loading="isImporting"
                    :disabled="!selectedGears.length || isImporting"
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
            image-src="/image/empty-gear-fade.png"
        />
    </div>
</template>

<script lang="ts" setup>
const props = defineProps<{
    isLoading: boolean;
    /** Shown instead of the gears */
    errorMessage?: string;
    importableGears: Gear[];
    emptyTitle: string;
    emptyDescription?: string;
}>();

const emit = defineEmits<{
    complete: [num: number];
}>();

const i18n = useI18n();
const { successToast } = useAppToast();
const userGearsStore = useUserGearsStore();
const { errorToast } = useErrorToast();
const { categoryKeys } = useGearCategoryList();

const fakeGears = Array.from({ length: 10 }, () =>
    dataUtils.convertedEditingGearToTempGear({}),
);

const groups = computed(() => {
    const getCategory = ({ category }: Gear): GearCategory =>
        categoryKeys.value.includes(category) ? category : 'others';
    return categoryKeys.value
        .map((category) => ({
            category,
            gears: props.importableGears.filter(
                (gear) => getCategory(gear) === category,
            ),
        }))
        .filter(({ gears }) => gears.length);
});

const isImporting = ref(false);
const selectedIds = ref(new Set<string>());
const selectedGears = computed(() =>
    props.importableGears.filter(({ id }) => selectedIds.value.has(id)),
);
const isAllSelected = (gears: Gear[]) =>
    gears.every(({ id }) => selectedIds.value.has(id));
const toggleAll = (gears: Gear[]) => {
    const isDeselecting = isAllSelected(gears);
    for (const { id } of gears) {
        if (isDeselecting) selectedIds.value.delete(id);
        else selectedIds.value.add(id);
    }
};

// everything is selected at first
watch(
    () => props.importableGears,
    (gears) => {
        selectedIds.value = new Set(gears.map(({ id }) => id));
    },
    { immediate: true },
);

const onImport = async () => {
    const gears = selectedGears.value;
    if (!gears.length) return;

    try {
        isImporting.value = true;
        await userGearsStore.createGears(gears);
        successToast(
            i18n.t(
                'FEEDBACK_GEARS_IMPORTED',
                { num: gears.length },
                gears.length,
            ),
        );
        emit('complete', gears.length);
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
