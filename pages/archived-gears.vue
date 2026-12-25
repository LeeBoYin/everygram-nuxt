<template>
    <SubPageAppHeader>
        <template #navigation>
            <div
                :class="[
                    'text-base font-semibold text-color truncate px-1 transition-all duration-200',
                    isPastTitle
                        ? 'opacity-100 translate-y-0'
                        : 'opacity-0 translate-y-1 pointer-events-none',
                ]"
                :aria-hidden="!isPastTitle"
            >
                {{ $t('PAGE_ARCHIVED_GEARS') }}
            </div>
        </template>
    </SubPageAppHeader>
    <PageLoading v-if="isFetchingGears" />
    <div v-else-if="archivedGears.length" class="@container">
        <div class="lg:@min-[60rem]:w-10/12 mx-auto">
            <div class="flex flex-col gap-2 lg:gap-4">
                <!-- header -->
                <div
                    class="pt-1 pb-3 flex items-baseline justify-between gap-3"
                >
                    <h1
                        ref="titleRef"
                        class="text-2xl font-bold text-color tracking-tight"
                    >
                        {{ $t('PAGE_ARCHIVED_GEARS') }}
                    </h1>
                    <GearNum
                        :num="archivedGears.length"
                        class="text-sm lg:text-base tabular-nums shrink-0"
                    />
                </div>
                <!-- archived gears list -->
                <div class="flex flex-col gap-8">
                    <div
                        v-for="(gears, year) in archivedGearsByYear"
                        :key="year"
                        class="flex flex-col gap-3"
                    >
                        <!-- year label -->
                        <h2
                            class="text-color text-lg lg:text-xl font-semibold tabular-nums"
                        >
                            {{ year === 'others' ? $t('LABEL_NO_DATE') : year }}
                        </h2>
                        <!-- gear cards -->
                        <GearCardList :gears="gears">
                            <template #gear-card="{ gear }">
                                <GearCardHorizontal
                                    :gear="gear"
                                    :action-items="[
                                        'edit',
                                        'unarchive',
                                        'delete',
                                    ]"
                                    clickable
                                    :is-active="gear.id === gearId"
                                    @gear-click="toggleGear"
                                    @gear-edit="
                                        openGear($event, { edit: true })
                                    "
                                    @gear-unarchive="onUnarchiveGear"
                                    @gear-delete="confirmDeleteGear"
                                >
                                    <template #info-left>
                                        <GearInfos
                                            :gear="gear"
                                            :infos="[
                                                'category-avatar',
                                                'weight',
                                            ]"
                                            class="text-color-light"
                                        />
                                    </template>
                                    <template #info-right>
                                        <GearInfos
                                            :gear="gear"
                                            :used-count="
                                                usageCounts.get(gear.id)
                                            "
                                            :infos="
                                                isLargeScreen
                                                    ? [
                                                          'usedCount',
                                                          'price',
                                                          'archived',
                                                      ]
                                                    : ['usedCount', 'archived']
                                            "
                                            class="text-color-light"
                                        />
                                    </template>
                                </GearCardHorizontal>
                            </template>
                        </GearCardList>
                    </div>
                </div>
            </div>
        </div>
    </div>
    <EmptyState
        v-else
        :title="$t('INFO_NO_ARCHIVED_GEARS')"
        :description="$t('INFO_NO_ARCHIVED_GEARS_DESC')"
        image-src="/image/empty-gear-fade.webp"
    />
    <GearPanel docked />
</template>

<script lang="ts" setup>
definePageMeta({
    middleware: ['auth-guard'],
    layout: 'sub-page',
});

const userGearsStore = useUserGearsStore();
const usageCounts = useGearUsageCounts();
const { isFetchingGears, archivedGears } = storeToRefs(userGearsStore);
const titleRef = ref<HTMLElement | null>(null);
const { isLargeScreen } = useDeviceMeta();
const { isPast: isPastTitle } = useScrollPastElement(titleRef);
const { unarchiveGear } = useArchiveGear();
const { confirmDeleteGear } = useDeleteGear();
const i18n = useI18n();
const { successToast } = useAppToast();

// for GearPanel
const { gearId, openGear, toggleGear } = useGearPanel();

// group archived gears by year from archived timestamp, others if archived timestamp is not available
const archivedGearsByYear = computed(() => {
    const grouped: Record<string, Gear[]> = {};
    archivedGears.value.forEach((gear) => {
        const year = gear.archived
            ? gear.archived.toDate().getFullYear().toString()
            : 'others';
        if (!grouped[year]) {
            grouped[year] = [];
        }
        grouped[year].push(gear);
    });

    // sort each group by archived timestamp
    Object.values(grouped).forEach((gears) => {
        gears.sort((a, b) => {
            return (
                (b.archived ? b.archived.toDate().getTime() : 0) -
                (a.archived ? a.archived.toDate().getTime() : 0)
            );
        });
    });

    return grouped;
});

const onUnarchiveGear = async (gear: Gear) => {
    await unarchiveGear(gear);
    successToast(i18n.t('FEEDBACK_GEAR_UNARCHIVED', { gearName: gear.name }));
};

useHead({
    title: i18n.t('PAGE_ARCHIVED_GEARS'),
});
</script>
