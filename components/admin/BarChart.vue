<template>
    <p v-if="!items.length" class="m-0 text-muted-color">沒有資料</p>
    <div
        v-else
        :style="{ height: `${items.length * ROW_HEIGHT + AXIS_HEIGHT}px` }"
        role="img"
        :aria-label="labels.join('、')"
    >
        <AdminBaseChart
            type="bar"
            :data="chartData"
            :options="chartOptions"
            class="h-full"
        />
    </div>
</template>

<script setup lang="ts">
const ROW_HEIGHT = 32;
const AXIS_HEIGHT = 32;

const colorMode = useColorMode();
const isDark = computed(() => colorMode.value === 'dark');
const barColor = computed(() => (isDark.value ? '#c4b299' : '#7e6e58'));

const chartOptions = computed(() => ({
    indexAxis: 'y' as const,
    maintainAspectRatio: false,
    animation: false as const,
    plugins: { legend: { display: false } },
    scales: {
        x: {
            beginAtZero: true,
            ticks: {
                precision: 0,
                color: isDark.value ? '#c2bbb2' : '#665f58',
            },
            grid: { color: isDark.value ? '#3e3934' : '#ededed' },
            border: { display: false },
        },
        y: {
            grid: { display: false },
            ticks: { color: isDark.value ? '#c2bbb2' : '#665f58' },
        },
    },
}));

const props = defineProps<{ items: { label: string; count: number }[] }>();

// the count is part of the label, so values are readable without hovering
const labels = computed(() =>
    props.items.map(
        ({ label, count }) => `${label}（${formatAdminNumber(count)}）`,
    ),
);
const chartData = computed(() => ({
    labels: labels.value,
    datasets: [
        {
            label: '數量',
            data: props.items.map(({ count }) => count),
            backgroundColor: barColor.value,
            borderRadius: 4,
            maxBarThickness: 18,
        },
    ],
}));
</script>
