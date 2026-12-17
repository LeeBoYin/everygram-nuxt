<template>
    <slot v-if="latest" :stats="latest" :previous="previous" />
    <div
        v-else
        class="bg-white border border-surface-200 dark:border-surface-600 rounded-md p-8 text-muted-color"
    >
        {{ isLoading ? '讀取中…' : '還沒有統計資料，請按「重新計算」。' }}
    </div>
</template>

<script setup lang="ts">
// renders its slot once the latest stats are available
const { latest, previous, isLoading } = useAdminStats();
</script>
