<template>
    <h1 class="text-2xl font-semibold text-color mt-0 mb-4">使用者</h1>
    <AdminStatsState v-slot="{ stats }">
        <div class="grid grid-cols-12 gap-4">
            <div class="col-span-3">
                <AdminKpiCard
                    label="DAU（1 天內活躍）"
                    :value="formatAdminNumber(stats.users.dau)"
                />
            </div>
            <div class="col-span-3">
                <AdminKpiCard
                    label="WAU（7 天內活躍）"
                    :value="formatAdminNumber(stats.users.wau)"
                />
            </div>
            <div class="col-span-3">
                <AdminKpiCard
                    label="MAU（30 天內活躍）"
                    :value="formatAdminNumber(stats.users.mau)"
                />
            </div>
            <div class="col-span-3">
                <AdminKpiCard
                    label="沉睡（超過 90 天沒活躍）"
                    :value="formatAdminNumber(stats.users.dormant90d)"
                />
            </div>
            <div class="col-span-4">
                <AdminCard title="登入方式" class="h-full">
                    <AdminBarChart
                        :items="
                            toAdminChartItems(
                                stats.users.byProvider,
                                'provider',
                            )
                        "
                    />
                </AdminCard>
            </div>
            <div class="col-span-4">
                <AdminCard title="語言" class="h-full">
                    <AdminBarChart
                        :items="
                            toAdminChartItems(stats.users.byLocale, 'locale')
                        "
                    />
                </AdminCard>
            </div>
            <div class="col-span-4">
                <AdminCard title="幣別" class="h-full">
                    <AdminBarChart
                        :items="
                            toAdminChartItems(
                                stats.users.byCurrency,
                                'currency',
                            )
                        "
                    />
                </AdminCard>
            </div>
        </div>
    </AdminStatsState>

    <AdminCard title="使用者列表（即時資料）" class="mt-4">
        <div class="flex justify-between items-center mb-4">
            <UInput
                v-model="searchQuery"
                type="search"
                size="lg"
                placeholder="搜尋 email、名字"
                aria-label="搜尋使用者"
                class="w-80"
            />
            <span class="text-sm text-muted-color">
                共 {{ filteredRows.length }} 位
            </span>
        </div>
        <div class="overflow-x-auto">
            <table class="w-full text-sm text-left border-collapse">
                <thead>
                    <tr class="border-b border-surface-border text-color-light">
                        <th
                            v-for="col in userColumns"
                            :key="col.field"
                            class="py-2 px-3 font-semibold cursor-pointer select-none whitespace-nowrap"
                            @click="toggleSort(col.field)"
                        >
                            <span class="inline-flex items-center gap-1">
                                {{ col.header }}
                                <UIcon
                                    v-if="sortField === col.field"
                                    :name="
                                        sortOrder === 1
                                            ? 'i-material-symbols-light-arrow-upward-rounded'
                                            : 'i-material-symbols-light-arrow-downward-rounded'
                                    "
                                    class="size-4"
                                />
                            </span>
                        </th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-if="isLoadingRows">
                        <td
                            :colspan="userColumns.length"
                            class="py-6 px-3 text-center text-muted-color"
                        >
                            載入中...
                        </td>
                    </tr>
                    <tr v-else-if="!paginatedRows.length">
                        <td
                            :colspan="userColumns.length"
                            class="py-6 px-3 text-center text-muted-color"
                        >
                            沒有資料
                        </td>
                    </tr>
                    <tr
                        v-else
                        v-for="row in paginatedRows"
                        :key="row.uid"
                        class="border-b border-surface-border hover:bg-eg-brown-50 dark:hover:bg-surface-hover transition-colors"
                    >
                        <td class="py-2 px-3">{{ row.email }}</td>
                        <td class="py-2 px-3">{{ row.displayName }}</td>
                        <td class="py-2 px-3">
                            {{ formatAdminDate(row.created) }}
                        </td>
                        <td class="py-2 px-3">
                            {{ formatAdminDate(row.lastActive) }}
                        </td>
                        <td class="py-2 px-3">{{ row.gearCount }}</td>
                        <td class="py-2 px-3">{{ row.tripCount }}</td>
                        <td class="py-2 px-3">{{ row.tripShareCount }}</td>
                        <td class="py-2 px-3">
                            {{ formatAdminLocale(row.locale) }}
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
        <div
            v-if="sortedRows.length > PAGE_SIZE"
            class="flex justify-center mt-4"
        >
            <UPagination
                v-model:page="currentPage"
                :total="sortedRows.length"
                :items-per-page="PAGE_SIZE"
            />
        </div>
    </AdminCard>
</template>

<script setup lang="ts">
definePageMeta({
    layout: 'admin',
    middleware: ['admin-guard'],
});
useSeoMeta({ title: '使用者｜管理後台' });

const PAGE_SIZE = 50;
const userColumns = [
    { field: 'email', header: 'email' },
    { field: 'displayName', header: '名字' },
    { field: 'created', header: '註冊日' },
    { field: 'lastActive', header: '最後活躍' },
    { field: 'gearCount', header: '裝備數' },
    { field: 'tripCount', header: '行程數' },
    { field: 'tripShareCount', header: '公開行程數' },
    { field: 'locale', header: '語言' },
] as const;

type SortField = (typeof userColumns)[number]['field'];

const { fetchAdminUserRows } = useAdminStats();
const { errorToast } = useErrorToast();

const rows = ref<AdminUserRow[]>([]);
const isLoadingRows = ref(true);
const searchQuery = ref('');
const sortField = ref<SortField>('created');
const sortOrder = ref<1 | -1>(-1);
const currentPage = ref(1);

watch(searchQuery, () => {
    currentPage.value = 1;
});

const toggleSort = (field: SortField) => {
    if (sortField.value === field) {
        sortOrder.value = sortOrder.value === 1 ? -1 : 1;
    } else {
        sortField.value = field;
        sortOrder.value = -1;
    }
    currentPage.value = 1;
};

const filteredRows = computed(() => {
    const q = searchQuery.value.trim().toLowerCase();
    if (!q) return rows.value;
    return rows.value.filter(
        (r) =>
            r.email?.toLowerCase().includes(q) ||
            r.displayName?.toLowerCase().includes(q),
    );
});

const sortedRows = computed(() => {
    const field = sortField.value;
    const order = sortOrder.value;
    return [...filteredRows.value].sort((a, b) => {
        const av = a[field] ?? '';
        const bv = b[field] ?? '';
        if (av < bv) return -1 * order;
        if (av > bv) return 1 * order;
        return 0;
    });
});

const paginatedRows = computed(() => {
    const start = (currentPage.value - 1) * PAGE_SIZE;
    return sortedRows.value.slice(start, start + PAGE_SIZE);
});

onMounted(async () => {
    try {
        rows.value = await fetchAdminUserRows();
    } catch (error) {
        errorToast('讀取使用者列表失敗', error);
    } finally {
        isLoadingRows.value = false;
    }
});
</script>
