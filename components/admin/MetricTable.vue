<template>
    <div class="overflow-x-auto">
        <table class="w-full text-sm text-left border-collapse">
            <thead>
                <tr class="border-b border-surface-border text-color-light">
                    <th class="py-2 px-3 font-semibold">{{ header }}</th>
                    <th class="py-2 px-3 font-semibold text-right">p75</th>
                    <th class="py-2 px-3 font-semibold">評等</th>
                    <th class="py-2 px-3 font-semibold text-right">良好比例</th>
                    <th class="py-2 px-3 font-semibold text-right">樣本數</th>
                </tr>
            </thead>
            <tbody>
                <tr v-if="!rows.length">
                    <td
                        colspan="5"
                        class="py-4 px-3 text-center text-muted-color"
                    >
                        沒有資料
                    </td>
                </tr>
                <tr
                    v-for="row in rows"
                    :key="row.key"
                    class="border-b border-surface-border last:border-b-0 tabular-nums"
                    :data-row="row.key"
                >
                    <td class="py-2 px-3">
                        {{ row.label }}
                        <span v-if="row.note" class="text-muted-color ml-2">
                            {{ row.note }}
                        </span>
                    </td>
                    <td class="py-2 px-3 text-right">
                        {{
                            formatAdminMetric(
                                metric ?? (row.key as PerformanceMetricName),
                                row.summary.p75,
                            )
                        }}
                    </td>
                    <td class="py-2 px-3">
                        <template v-if="!row.summary.rating">—</template>
                        <span
                            v-else-if="row.summary.isSmallSample"
                            class="text-muted-color"
                        >
                            樣本不足
                        </span>
                        <UBadge
                            v-else
                            :label="ADMIN_RATING_LABELS[row.summary.rating]"
                            :color="COLORS[row.summary.rating]"
                            variant="subtle"
                        />
                    </td>
                    <td class="py-2 px-3 text-right">
                        {{
                            row.summary.goodRatio === null
                                ? '—'
                                : `${Math.round(row.summary.goodRatio * 100)}%`
                        }}
                    </td>
                    <td class="py-2 px-3 text-right">
                        {{ formatAdminNumber(row.summary.count) }}
                    </td>
                </tr>
            </tbody>
        </table>
    </div>
</template>

<script setup lang="ts">
const COLORS = { good: 'success', medium: 'warning', poor: 'error' } as const;

defineProps<{
    header: string;
    /** Without it, the key of each row is its metric */
    metric?: PerformanceMetricName;
    rows: {
        key: string;
        label: string;
        note?: string;
        summary: AdminMetricSummary;
    }[];
}>();
</script>
