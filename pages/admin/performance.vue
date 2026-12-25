<template>
    <h1 class="text-2xl font-semibold text-color mt-0 mb-4">效能</h1>
    <div class="flex flex-wrap gap-x-6 gap-y-2 mb-4">
        <div
            v-for="group in filterGroups"
            :key="group.label"
            class="flex gap-1"
            role="group"
            :aria-label="group.label"
        >
            <UButton
                v-for="option in group.options"
                :key="option.label"
                :label="option.label"
                :color="option.isActive ? 'primary' : 'neutral'"
                size="sm"
                :variant="option.isActive ? 'solid' : 'outline'"
                :aria-pressed="option.isActive"
                @click="option.select"
            />
        </div>
    </div>

    <div
        v-if="isLoading || hasError || !hasRows"
        class="bg-surface-card rounded-xl p-8 text-color-light text-base"
    >
        <template v-if="isLoading">讀取中…</template>
        <template v-else-if="hasError">讀取失敗，請重新整理。</template>
        <template v-else>
            這個範圍沒有效能數據。每天凌晨會統計前一天的資料。
        </template>
    </div>
    <template v-else>
        <AdminCard title="各項指標" class="mb-4">
            <AdminMetricTable header="指標" :rows="toMetricRows(shownDays)" />
            <p class="text-sm text-muted-color mb-0">
                p75：75% 的情況比這個數字快。少於
                {{ ADMIN_SMALL_SAMPLES }}
                個樣本時不評等。CLS 只有 Chromium 瀏覽器提供。
            </p>
        </AdminCard>

        <div class="flex flex-wrap gap-1 mb-4" role="group" aria-label="指標">
            <UButton
                v-for="option in ADMIN_PERFORMANCE_METRICS"
                :key="option.key"
                :label="option.label"
                :color="metric === option.key ? 'primary' : 'neutral'"
                size="sm"
                :variant="metric === option.key ? 'solid' : 'ghost'"
                :aria-pressed="metric === option.key"
                @click="metric = option.key"
            />
        </div>
        <div class="grid grid-cols-12 gap-4 mb-4">
            <AdminCard title="依頁面" class="col-span-6">
                <AdminMetricTable
                    header="頁面"
                    :metric="metric"
                    :rows="toPageRows(shownDays, metric)"
                />
            </AdminCard>
            <AdminCard title="依版本" class="col-span-6">
                <AdminMetricTable
                    header="版本"
                    :metric="metric"
                    :rows="versionRows"
                />
            </AdminCard>
            <AdminCard :title="trendTitle" class="col-span-12">
                <AdminLineChart
                    :label="trendTitle"
                    :labels="dates"
                    :values="toTrend(shownDays, dates, metric)"
                    :is-decimal="metric === 'cls'"
                />
            </AdminCard>
        </div>
    </template>
</template>

<script setup lang="ts">
definePageMeta({
    layout: 'admin',
    middleware: ['admin-guard'],
});
useSeoMeta({ title: '效能｜管理後台' });

const { days, lastDate, isLoading, hasError, load } = useAdminPerformance();

const env = ref<AnalyticsEnv>('production');
const range = ref<AdminPerformanceRange>(28);
const platform = ref<AnalyticsPlatform>();
const loadFilter = ref<PerformanceLoad>();
const metric = ref<PerformanceMetricName>('data_ready');
onMounted(() => watch(range, (value) => load(value), { immediate: true }));

const toOptions = <T,>(
    current: Ref<T>,
    options: readonly (readonly [T, string])[],
) =>
    options.map(([value, label]) => ({
        label,
        isActive: current.value === value,
        select: () => {
            current.value = value;
        },
    }));
const filterGroups = computed(() => [
    {
        label: '環境',
        options: toOptions<AnalyticsEnv>(env, [
            ['production', '正式版'],
            ['staging', 'develop'],
        ]),
    },
    {
        label: '區間',
        options: toOptions<AdminPerformanceRange>(
            range,
            ADMIN_PERFORMANCE_RANGES.map(
                (value) => [value, `近 ${value} 天`] as const,
            ),
        ),
    },
    {
        label: '平台',
        options: toOptions<AnalyticsPlatform | undefined>(platform, [
            [undefined, '全部平台'],
            ...typedEntries(ADMIN_PLATFORM_LABELS),
        ]),
    },
    {
        label: '開啟方式',
        options: toOptions<PerformanceLoad | undefined>(loadFilter, [
            [undefined, '全部開啟方式'],
            ...typedEntries(ADMIN_LOAD_LABELS),
        ]),
    },
]);

const dates = computed(() => toAdminDays(lastDate, range.value));
const shownDays = computed(() =>
    filterPerformanceDays(
        (days.value[env.value] ?? []).filter(
            ({ date }) => date >= dates.value[0]!,
        ),
        { platform: platform.value, load: loadFilter.value },
    ),
);
const hasRows = computed(() => shownDays.value.some(({ rows }) => rows.length));
const versionRows = computed(() =>
    toVersionRows(shownDays.value, metric.value).map((row) => ({
        ...row,
        note: `${row.firstSeen} 起`,
    })),
);
const trendTitle = computed(
    () =>
        `每日 p75：${ADMIN_PERFORMANCE_METRICS.find(({ key }) => key === metric.value)!.label}`,
);

function typedEntries<K extends string>(labels: Record<K, string>) {
    return Object.entries(labels) as [K, string][];
}
</script>
