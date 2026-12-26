<template>
    <p v-if="!labels.length" class="m-0 text-muted-color">沒有資料</p>
    <div v-else class="h-60" role="img" :aria-label="description">
        <AdminBaseChart
            type="line"
            :data="chartData"
            :options="chartOptions"
            class="h-full"
        />
    </div>
</template>

<script setup lang="ts">
const colorMode = useColorMode();
const isDark = computed(() => colorMode.value === 'dark');

const lineColor = computed(() => (isDark.value ? '#c4b299' : '#7e6e58'));

const chartOptions = computed(() => ({
    maintainAspectRatio: false,
    animation: false as const,
    // show the value of the nearest month without hitting the point
    interaction: { mode: 'index' as const, intersect: false },
    plugins: { legend: { display: false } },
    scales: {
        x: {
            grid: { display: false },
            ticks: { color: isDark.value ? '#c2bbb2' : '#665f58' },
        },
        y: {
            beginAtZero: true,
            ticks: {
                precision: props.isDecimal ? undefined : 0,
                color: isDark.value ? '#c2bbb2' : '#665f58',
            },
            grid: { color: isDark.value ? '#3e3934' : '#ededed' },
            border: { display: false },
        },
    },
}));

// months or days. A `null` value is one without data, shown as a gap
const props = defineProps<{
    label: string;
    labels: string[];
    values: (number | null)[];
    isDecimal?: boolean; // the values are not whole numbers
}>();

const description = computed(
    () =>
        `${props.label}：${props.labels
            .map((name, index) => {
                const value = props.values[index];
                return `${name} ${value == null ? '沒有資料' : formatAdminNumber(value)}`;
            })
            .join('、')}`,
);
const chartData = computed(() => ({
    labels: props.labels,
    datasets: [
        {
            label: props.label,
            data: props.values,
            borderColor: lineColor.value,
            backgroundColor: lineColor.value,
            borderWidth: 2,
            // smaller when there are many, such as 90 days
            pointRadius: props.labels.length > 31 ? 2 : 4,
            pointHoverRadius: 6,
        },
    ],
}));
</script>
