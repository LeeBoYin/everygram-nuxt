<template>
    <AdminCard :title="funnel.label" class="h-full">
        <p v-if="funnel.note" class="text-sm text-color-light -mt-2 mb-3">
            {{ funnel.note }}
        </p>
        <p v-if="funnel.isSmallSample" class="text-sm text-muted-color mb-3">
            樣本少，僅供參考
        </p>
        <ol class="list-none p-0 m-0 flex flex-col gap-3">
            <li v-for="(step, index) in funnel.steps" :key="index">
                <div class="flex justify-between gap-4 text-sm text-color">
                    <span>{{ index + 1 }}. {{ step.label }}</span>
                    <span class="tabular-nums whitespace-nowrap">
                        {{ formatAdminNumber(step.sessions) }} 階段
                        <span v-if="index > 0" class="text-color-light">
                            ・{{ formatAdminPercent(step.rate) }}
                        </span>
                    </span>
                </div>
                <div
                    class="h-3 mt-1 rounded-full bg-surface-ground overflow-hidden"
                    aria-hidden="true"
                >
                    <div
                        class="funnel-bar h-full rounded-full"
                        :style="{ width: `${step.width * 100}%` }"
                    />
                </div>
            </li>
        </ol>
        <p class="text-sm text-color mb-0 mt-4 tabular-nums">
            整體轉換率 {{ formatAdminPercent(funnel.overallRate) }}
        </p>
    </AdminCard>
</template>

<script setup lang="ts">
defineProps<{ funnel: AdminFunnel }>();
</script>

<style scoped lang="scss">
// the same colors as the charts
.funnel-bar {
    background-color: #7e6e58;
}

:global(.dark .funnel-bar) {
    background-color: #c4b299;
}
</style>
