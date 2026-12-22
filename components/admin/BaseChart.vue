<template>
    <div class="relative w-full h-full">
        <canvas ref="canvasRef" />
    </div>
</template>

<script setup lang="ts">
import Chart from 'chart.js/auto';
import type { ChartConfiguration, ChartType } from 'chart.js';

const props = defineProps<{
    type: ChartType;
    data: ChartConfiguration['data'];
    options?: ChartConfiguration['options'];
}>();

const canvasRef = ref<HTMLCanvasElement | null>(null);
let chartInstance: Chart | null = null;

const renderChart = () => {
    if (!canvasRef.value) return;
    if (chartInstance) {
        chartInstance.destroy();
    }
    chartInstance = new Chart(canvasRef.value, {
        type: props.type,
        data: props.data,
        options: props.options,
    });
};

onMounted(() => {
    renderChart();
});

watch(
    () => props.data,
    (newData) => {
        if (!chartInstance) {
            renderChart();
            return;
        }
        chartInstance.data = newData;
        chartInstance.update();
    },
);

watch(
    () => props.options,
    () => {
        renderChart();
    },
);

onBeforeUnmount(() => {
    chartInstance?.destroy();
    chartInstance = null;
});
</script>
