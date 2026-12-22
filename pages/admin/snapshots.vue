<template>
    <h1 class="text-2xl font-semibold text-color mt-0 mb-4">歷史</h1>
    <div
        v-if="!selected"
        class="bg-surface-card rounded-xl p-8 text-color-light text-base"
    >
        <template v-if="isLoading">讀取中…</template>
        <template v-else-if="hasError">讀取失敗，請重新整理。</template>
        <template v-else>
            還沒有每月 snapshot。每月 1 日會自動產生上個月的 snapshot。
        </template>
    </div>
    <template v-else>
        <div class="flex items-center gap-4 mb-4">
            <USelect
                :model-value="selectedPeriod ?? undefined"
                :items="periods"
                size="lg"
                aria-label="月份"
                class="w-56"
                @update:model-value="(v) => (selectedPeriod = v)"
            />
            <span class="text-sm text-muted-color">
                {{ selected.period }} 的月底數據，計算時間：{{
                    formatAdminDate(selected.computedAt)
                }}
            </span>
        </div>
        <AdminOverview :stats="selected" :previous="previous" />
    </template>
</template>

<script setup lang="ts">
definePageMeta({
    layout: 'admin',
    middleware: ['admin-guard'],
});
useSeoMeta({ title: '歷史｜管理後台' });

const { snapshots, isLoading, hasError } = useAdminHistory();
const selectedPeriod = ref<string | null>(null);

// newest first
const periods = computed(() =>
    snapshots.value.map(({ period }) => period!).reverse(),
);
const findSnapshot = (period: string) =>
    snapshots.value.find((stats) => stats.period === period);

const selected = computed(() =>
    selectedPeriod.value ? findSnapshot(selectedPeriod.value) : undefined,
);
// only the month right before counts as "last month"
const previous = computed(() =>
    selectedPeriod.value
        ? findSnapshot(shiftAdminMonth(selectedPeriod.value, -1))
        : undefined,
);

// select the newest month once loaded
watch(periods, ([newest]) => {
    selectedPeriod.value = newest ?? null;
});
</script>
