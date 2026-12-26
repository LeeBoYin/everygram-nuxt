<template>
    <h1 class="text-2xl font-semibold text-color mt-0 mb-4">事件分析</h1>
    <div
        v-if="isLoading || hasError || !latest || !period || !summary"
        class="bg-surface-card rounded-xl p-8 text-color-light text-base"
    >
        <template v-if="isLoading">讀取中…</template>
        <template v-else-if="hasError">讀取失敗，請重新整理。</template>
        <template v-else>
            還沒有事件統計。每天凌晨會統計前一天的資料。
        </template>
    </div>
    <template v-else>
        <div class="flex justify-between items-center gap-4 mb-4">
            <p class="m-0 text-sm text-color-light tabular-nums">
                事件統計到 {{ latest.date }}，每天凌晨更新
            </p>
            <div class="flex gap-1" role="group" aria-label="區間">
                <UButton
                    v-for="days in ADMIN_EVENT_RANGES"
                    :key="days"
                    :label="`近 ${days} 天`"
                    :color="range === days ? 'primary' : 'neutral'"
                    size="md"
                    :variant="range === days ? 'solid' : 'outline'"
                    :aria-pressed="range === days"
                    @click="range = days"
                />
            </div>
        </div>

        <!-- summary -->
        <div class="grid grid-cols-12 gap-4 mb-4">
            <div class="col-span-3">
                <AdminKpiCard
                    label="活躍會員"
                    :value="formatAdminNumber(summary.members)"
                    change-label="較前期"
                    :change="formatAdminEventChange(summary.membersChange)"
                />
            </div>
            <div class="col-span-3">
                <AdminKpiCard
                    label="活躍訪客階段"
                    :value="formatAdminNumber(summary.guestSessions)"
                    change-label="較前期"
                    :change="
                        formatAdminEventChange(summary.guestSessionsChange)
                    "
                />
            </div>
            <div class="col-span-6">
                <AdminCard title="使用平台（工作階段）" class="h-full">
                    <dl class="flex gap-8 m-0">
                        <div
                            v-for="platform in summary.platforms"
                            :key="platform.platform"
                        >
                            <dt class="text-sm text-color-light">
                                {{ platform.label }}
                            </dt>
                            <dd class="m-0 mt-1 text-color tabular-nums">
                                <span class="text-2xl font-semibold">
                                    {{ formatAdminPercent(platform.ratio) }}
                                </span>
                                <span class="text-sm text-color-light ml-2">
                                    {{ formatAdminNumber(platform.count) }}
                                </span>
                            </dd>
                        </div>
                    </dl>
                </AdminCard>
            </div>
        </div>

        <!-- ranking -->
        <AdminCard title="功能熱度排行" class="mb-4">
            <div
                class="flex flex-wrap gap-1 mb-3"
                role="group"
                aria-label="模組"
            >
                <UButton
                    v-for="option in moduleOptions"
                    :key="option.key"
                    :label="option.label"
                    :color="moduleFilter === option.key ? 'primary' : 'neutral'"
                    size="sm"
                    :variant="moduleFilter === option.key ? 'solid' : 'ghost'"
                    :aria-pressed="moduleFilter === option.key"
                    @click="moduleFilter = option.key"
                />
            </div>
            <p
                v-if="summary.members < ADMIN_SMALL_MEMBERS"
                class="text-sm text-muted-color mt-0"
            >
                活躍會員少於
                {{ ADMIN_SMALL_MEMBERS }} 位，會員使用率樣本少，僅供參考。
            </p>
            <div class="overflow-x-auto">
                <table class="w-full text-sm text-left border-collapse">
                    <thead>
                        <tr
                            class="border-b border-surface-border text-color-light"
                        >
                            <th
                                v-for="column in columns"
                                :key="column.label"
                                class="py-2 px-3 font-semibold whitespace-nowrap"
                                :class="{ 'text-right': column.isNumber }"
                                :aria-sort="
                                    column.sortKey === sortKey
                                        ? 'descending'
                                        : undefined
                                "
                            >
                                <button
                                    v-if="column.sortKey"
                                    type="button"
                                    class="inline-flex items-center gap-1 font-semibold cursor-pointer"
                                    @click="sortKey = column.sortKey"
                                >
                                    {{ column.label }}
                                    <UIcon
                                        v-if="column.sortKey === sortKey"
                                        name="i-material-symbols-light-arrow-downward-rounded"
                                        class="size-4"
                                    />
                                </button>
                                <template v-else>{{ column.label }}</template>
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        <template v-for="row in visibleRows" :key="row.name">
                            <tr
                                class="border-b border-surface-border cursor-pointer hover:bg-surface-hover"
                                :data-event="row.name"
                                @click="toggleRow(row.name)"
                            >
                                <td class="py-2 px-3">
                                    <!-- the click reaches the row -->
                                    <button
                                        type="button"
                                        class="inline-flex items-center gap-1 text-left cursor-pointer"
                                        :aria-expanded="
                                            expandedName === row.name
                                        "
                                    >
                                        <UIcon
                                            :name="
                                                expandedName === row.name
                                                    ? 'i-material-symbols-light-keyboard-arrow-down-rounded'
                                                    : 'i-material-symbols-light-chevron-right-rounded'
                                            "
                                            class="size-4 shrink-0"
                                        />
                                        {{ row.label }}
                                    </button>
                                    <span
                                        v-if="row.note"
                                        class="text-muted-color ml-2"
                                    >
                                        {{ row.note }}
                                    </span>
                                </td>
                                <td class="py-2 px-3 text-color-light">
                                    {{ row.moduleLabel }}
                                </td>
                                <td class="py-2 px-3 text-right tabular-nums">
                                    {{ formatAdminNumber(row.count) }}
                                </td>
                                <td class="py-2 px-3 text-right tabular-nums">
                                    {{ formatAdminNumber(row.members) }}
                                </td>
                                <td class="py-2 px-3 text-right tabular-nums">
                                    {{ formatAdminPercent(row.memberRate) }}
                                </td>
                                <td class="py-2 px-3 text-right tabular-nums">
                                    {{ formatAdminPercent(row.repeatRate) }}
                                    <span
                                        v-if="row.isSmallRepeatSample"
                                        class="text-muted-color"
                                        title="樣本少，僅供參考"
                                    >
                                        ＊
                                    </span>
                                </td>
                                <td class="py-2 px-3 text-right tabular-nums">
                                    {{ formatAdminNumber(row.guestSessions) }}
                                </td>
                                <td class="py-2 px-3 text-right tabular-nums">
                                    {{ formatAdminEventChange(row.change) }}
                                </td>
                            </tr>
                            <tr
                                v-if="detail && expandedName === row.name"
                                class="border-b border-surface-border bg-surface-ground"
                            >
                                <td :colspan="columns.length" class="py-3 px-8">
                                    <div class="flex flex-wrap gap-10">
                                        <div
                                            v-for="group in detail"
                                            :key="group.key"
                                        >
                                            <div
                                                class="font-semibold text-color-light mb-1"
                                            >
                                                {{ group.label }}
                                            </div>
                                            <div
                                                v-for="item in group.items"
                                                :key="item.key"
                                                class="flex justify-between gap-4 tabular-nums"
                                            >
                                                <span>{{ item.label }}</span>
                                                <span>
                                                    {{
                                                        formatAdminNumber(
                                                            item.count,
                                                        )
                                                    }}（{{
                                                        formatAdminPercent(
                                                            item.ratio,
                                                        )
                                                    }}）
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </td>
                            </tr>
                        </template>
                    </tbody>
                </table>
            </div>
            <p class="text-sm text-muted-color mb-0">
                使用率和重複使用率只看會員。＊ 樣本少（少於
                {{ ADMIN_SMALL_MEMBERS }} 位會員），僅供參考。
            </p>
        </AdminCard>

        <!-- trends -->
        <AdminCard title="事件趨勢" class="mb-4">
            <div class="flex flex-wrap gap-6 mb-4">
                <div class="flex gap-1" role="group" aria-label="時間單位">
                    <UButton
                        v-for="option in granularityOptions"
                        :key="option.key"
                        :label="option.label"
                        :color="
                            granularity === option.key ? 'primary' : 'neutral'
                        "
                        size="sm"
                        :variant="
                            granularity === option.key ? 'solid' : 'outline'
                        "
                        :aria-pressed="granularity === option.key"
                        @click="granularity = option.key"
                    />
                </div>
                <div class="flex gap-1" role="group" aria-label="指標">
                    <UButton
                        v-for="option in ADMIN_EVENT_METRICS"
                        :key="option.key"
                        :label="option.label"
                        :color="metric === option.key ? 'primary' : 'neutral'"
                        size="sm"
                        :variant="metric === option.key ? 'solid' : 'outline'"
                        :aria-pressed="metric === option.key"
                        @click="metric = option.key"
                    />
                </div>
            </div>
            <div
                v-for="group in ADMIN_EVENT_MODULES"
                :key="group.key"
                class="flex gap-3 mb-2 text-sm"
            >
                <div class="w-24 shrink-0 text-color-light">
                    {{ group.label }}
                </div>
                <div class="flex flex-wrap gap-x-4 gap-y-1">
                    <UCheckbox
                        v-for="event in group.events"
                        :key="event.name"
                        :id="`event-${event.name}`"
                        :label="event.label"
                        :model-value="selectedNames.includes(event.name)"
                        @update:model-value="
                            (checked) =>
                                selectEvent(event.name, checked === true)
                        "
                    />
                </div>
            </div>
        </AdminCard>
        <p v-if="hasTrendError" class="text-muted-color">
            趨勢資料讀取失敗，請重新整理。
        </p>
        <p v-else-if="!selectedNames.length" class="text-muted-color">
            請至少選一個事件。
        </p>
        <p
            v-else-if="granularity === 'monthly' && monthly?.length === 0"
            class="text-muted-color"
        >
            還沒有每月資料，每個月結束後產生。
        </p>
        <div v-else class="grid grid-cols-12 gap-4 mb-4">
            <div v-for="chart in charts" :key="chart.name" class="col-span-6">
                <AdminCard :title="chart.label" class="h-full">
                    <AdminLineChart
                        :label="chart.label"
                        :labels="chart.labels"
                        :values="chart.values"
                    />
                </AdminCard>
            </div>
        </div>

        <!-- funnels -->
        <h2 class="text-lg font-semibold text-color mt-6 mb-3">
            關鍵漏斗（工作階段）
        </h2>
        <div class="grid grid-cols-12 gap-4 mb-4">
            <div v-for="funnel in funnels" :key="funnel.key" class="col-span-6">
                <AdminFunnelCard :funnel="funnel" />
            </div>
        </div>

        <!-- versions, to see when `userGears` is not needed any more -->
        <AdminCard title="舊版 App" class="mb-4">
            <p v-if="!period.withoutVersion" class="m-0 text-color-light">
                這段期間還沒有統計版本。
            </p>
            <p
                v-else-if="!period.withoutVersion.lastDate"
                class="m-0 text-color"
            >
                這段期間沒有人使用舊版。
            </p>
            <p v-else class="m-0 text-color tabular-nums">
                {{ formatAdminNumber(period.withoutVersion.sessions) }}
                個工作階段使用舊版，最後一次在
                {{ period.withoutVersion.lastDate }}
            </p>
            <p class="text-sm text-color-light mb-0">
                舊版是指不會回報版本的
                App。不含管理員，也不含拒絕統計的人，所以實際使用的人可能更多。
            </p>
        </AdminCard>

        <!-- referrers -->
        <AdminCard title="訪客來源">
            <p class="text-sm text-color-light -mt-2">
                只算進入獲客漏斗的工作階段。很多 App
                內建瀏覽器不帶來源，會算成「直接進入」，所以「社群」是低估值。
            </p>
            <table class="w-full text-sm text-left border-collapse">
                <thead>
                    <tr class="border-b border-surface-border text-color-light">
                        <th class="py-2 px-3 font-semibold">來源</th>
                        <th class="py-2 px-3 font-semibold text-right">
                            工作階段
                        </th>
                        <th class="py-2 px-3 font-semibold text-right">
                            註冊數
                        </th>
                        <th class="py-2 px-3 font-semibold text-right">
                            註冊率
                        </th>
                    </tr>
                </thead>
                <tbody>
                    <tr
                        v-for="row in referrers"
                        :key="row.referrer"
                        class="border-b border-surface-border last:border-b-0 tabular-nums"
                        :data-referrer="row.referrer"
                    >
                        <td class="py-2 px-3">{{ row.label }}</td>
                        <td class="py-2 px-3 text-right">
                            {{ formatAdminNumber(row.sessions) }}
                        </td>
                        <td class="py-2 px-3 text-right">
                            {{ formatAdminNumber(row.signUps) }}
                        </td>
                        <td class="py-2 px-3 text-right">
                            {{ formatAdminPercent(row.signUpRate) }}
                        </td>
                    </tr>
                </tbody>
            </table>
        </AdminCard>
    </template>
</template>

<script setup lang="ts">
import type { AnalyticsEventName } from '~/utils/constants/analytics-schema';

definePageMeta({
    layout: 'admin',
    middleware: ['admin-guard'],
});
useSeoMeta({ title: '事件分析｜管理後台' });

const {
    latest,
    previous,
    daily,
    monthly,
    isLoading,
    hasError,
    hasTrendError,
    loadDaily,
    loadMonthly,
} = useAdminEvents();

const range = ref<AdminEventRange>(30);
const period = computed(() => latest.value?.windows[`${range.value}`]);
const previousPeriod = computed(
    () => previous.value[range.value]?.windows[`${range.value}`],
);
const summary = computed(
    () =>
        period.value &&
        buildAdminSummary(period.value, previousPeriod.value, range.value),
);

// ranking
const columns: {
    label: string;
    isNumber?: true;
    sortKey?: AdminEventSortKey;
}[] = [
    { label: '事件' },
    { label: '模組' },
    { label: '次數', isNumber: true, sortKey: 'count' },
    { label: '會員', isNumber: true },
    { label: '會員使用率', isNumber: true, sortKey: 'memberRate' },
    { label: '重複使用率', isNumber: true, sortKey: 'repeatRate' },
    { label: '訪客階段', isNumber: true },
    { label: '次數較前期', isNumber: true },
];
const moduleOptions: { key: AnalyticsModule | 'all'; label: string }[] = [
    { key: 'all', label: '全部' },
    ...ADMIN_EVENT_MODULES.map(({ key, label }) => ({ key, label })),
];
const moduleFilter = ref<AnalyticsModule | 'all'>('all');
const sortKey = ref<AdminEventSortKey>('memberRate');
const rows = computed(() =>
    period.value
        ? buildAdminEventRows(period.value, previousPeriod.value, range.value)
        : [],
);
const visibleRows = computed(() =>
    sortAdminEventRows(
        rows.value.filter(
            (row) =>
                moduleFilter.value === 'all' ||
                row.module === moduleFilter.value,
        ),
        sortKey.value,
    ),
);
const expandedName = ref<AnalyticsEventName | null>(null);
const toggleRow = (name: AnalyticsEventName) => {
    expandedName.value = expandedName.value === name ? null : name;
};
const detail = computed(() => {
    if (!period.value || !expandedName.value) return null;
    const { params, platforms } = buildAdminEventDetail(
        period.value,
        expandedName.value,
    );
    return [...params, { key: 'platform', label: '平台', items: platforms }];
});

// trends
const granularityOptions = [
    { key: 'daily', label: '每日' },
    { key: 'monthly', label: '每月' },
] as const;
const granularity = ref<'daily' | 'monthly'>('daily');
const metric = ref<AdminEventMetric>('count');
const selectedNames = ref<AnalyticsEventName[]>([]);
// the four most used ones to start with, then left as the admin chose
const stopSelectingTop = watch(rows, (value) => {
    if (!value.length) return;
    selectedNames.value = sortAdminEventRows(value, 'memberRate')
        .slice(0, 4)
        .map(({ name }) => name);
    nextTick(() => stopSelectingTop());
});
const selectEvent = (name: AnalyticsEventName, isSelected: boolean) => {
    selectedNames.value = isSelected
        ? [...selectedNames.value, name]
        : selectedNames.value.filter((selected) => selected !== name);
};

watch(
    [latest, range, granularity],
    () => {
        if (!latest.value) return;
        if (granularity.value === 'daily') loadDaily(range.value);
        else loadMonthly();
    },
    { immediate: true },
);

const series = computed(() => {
    if (!latest.value) return { periods: [], labels: [], stats: {} };
    if (granularity.value === 'daily') {
        const days = toAdminDays(latest.value.date, range.value);
        return {
            periods: days,
            labels: days.map((day) => day.slice(5)),
            stats: daily.value,
        };
    }
    // every month from the first one, so missing ones stay visible
    const docs = monthly.value ?? [];
    const months: string[] = [];
    const last = docs.at(-1)?.month;
    for (let month = docs[0]?.month; month && last && month <= last;) {
        months.push(month);
        month = shiftAdminMonth(month, 1);
    }
    return {
        periods: months,
        labels: months,
        stats: Object.fromEntries(docs.map((item) => [item.month, item])),
    };
});
const charts = computed(() =>
    selectedNames.value.map((name) => ({
        name,
        label: getAdminEventLabel(name),
        labels: series.value.labels,
        values: buildAdminEventTrend(
            series.value.periods,
            series.value.stats,
            name,
            metric.value,
        ),
    })),
);

const funnels = computed(() =>
    period.value ? buildAdminFunnels(period.value) : [],
);
const referrers = computed(() =>
    period.value ? buildAdminReferrers(period.value) : [],
);
</script>
