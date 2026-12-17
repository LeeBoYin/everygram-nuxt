<template>
    <div class="overflow-x-auto">
        <table class="w-full text-sm text-left border-collapse">
            <thead>
                <tr
                    class="border-b border-surface-200 dark:border-surface-600 text-color-light"
                >
                    <th class="py-2 px-3 w-12 font-semibold">#</th>
                    <th
                        v-for="column in columns"
                        :key="column.field"
                        class="py-2 px-3 font-semibold"
                    >
                        {{ column.header }}
                    </th>
                </tr>
            </thead>
            <tbody>
                <tr v-if="!rows.length">
                    <td
                        :colspan="columns.length + 1"
                        class="py-4 px-3 text-center text-muted-color"
                    >
                        沒有資料
                    </td>
                </tr>
                <tr
                    v-for="(row, index) in rows"
                    :key="index"
                    class="border-b border-surface-200 dark:border-surface-600 last:border-b-0"
                >
                    <td class="py-2 px-3 text-color-light">{{ index + 1 }}</td>
                    <td
                        v-for="column in columns"
                        :key="column.field"
                        class="py-2 px-3"
                    >
                        <slot :name="column.field" :row="row">
                            {{ row[column.field] }}
                        </slot>
                    </td>
                </tr>
            </tbody>
        </table>
    </div>
</template>

<script setup lang="ts">
defineProps<{
    columns: { field: string; header: string }[];
    rows: Record<string, any>[];
}>();
</script>
