<template>
    <slot v-if="latest" :stats="latest" :previous="previous" />
    <div
        v-else
        class="bg-surface-card rounded-xl p-8 text-color-light text-base"
    >
        {{ isLoading ? '讀取中…' : '還沒有統計資料，請按「重新計算」。' }}
    </div>
</template>

<script setup lang="ts">
// renders its slot once the latest stats are available
const { latest, previous, isLoading } = useAdminStats();
</script>
