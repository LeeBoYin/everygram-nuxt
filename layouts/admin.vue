<template>
    <!-- admin dashboard: desktop only, zh-TW only -->
    <div class="admin-layout">
        <aside
            class="admin-layout__sidebar flex flex-col gap-1 p-4 bg-white border-r border-surface-200 dark:border-surface-600"
        >
            <div class="px-2 pt-2 pb-6">
                <NuxtLink to="/admin">
                    <img
                        src="/image/logo-horizontal.svg"
                        alt="Everygram"
                        height="24px"
                    />
                </NuxtLink>
                <div class="text-sm text-muted-color mt-2">管理後台</div>
            </div>
            <NuxtLink
                v-for="item in navItems"
                :key="item.to"
                :to="item.to"
                class="admin-layout__nav-item"
                exact-active-class="admin-layout__nav-item--active"
            >
                <i :class="item.icon"></i>{{ item.label }}
            </NuxtLink>
            <NuxtLink to="/trips" class="admin-layout__nav-item mt-auto">
                <i class="pi pi-arrow-left"></i>回到 Everygram
            </NuxtLink>
        </aside>
        <div class="admin-layout__main">
            <div class="admin-layout__content">
                <div class="flex justify-end items-center gap-4 mb-4">
                    <span class="text-sm text-muted-color">
                        最後更新：{{ lastUpdated }}
                    </span>
                    <UButton
                        label="重新計算"
                        size="sm"
                        variant="outline"
                        :loading="isRefreshing"
                        @click="refreshStats"
                    >
                        <template #leading>
                            <i class="pi pi-refresh" />
                        </template>
                    </UButton>
                </div>
                <slot />
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
const { isOwner } = useAdminRole();
const { latest, isRefreshing, fetchStats, refreshStats } = useAdminStats();

const lastUpdated = computed(() =>
    latest.value
        ? latest.value.computedAt
              .toDate()
              .toLocaleString('zh-TW', { timeZone: 'Asia/Taipei' })
        : '—',
);

onMounted(fetchStats);

const navItems = computed(() => [
    { label: '總覽', icon: 'pi pi-home', to: '/admin' },
    { label: '使用者', icon: 'pi pi-users', to: '/admin/users' },
    { label: '裝備', icon: 'pi pi-box', to: '/admin/gears' },
    { label: '行程', icon: 'pi pi-map', to: '/admin/trips' },
    { label: '趨勢', icon: 'pi pi-chart-line', to: '/admin/trends' },
    { label: '歷史', icon: 'pi pi-history', to: '/admin/snapshots' },
    ...(isOwner.value
        ? [{ label: '管理者', icon: 'pi pi-shield', to: '/admin/admins' }]
        : []),
]);
</script>

<style scoped lang="scss">
@import '~/assets/theme/themes/mytheme/_variables.scss';

$sidebar-width: 220px;

.admin-layout {
    display: flex;
    min-height: 100vh;
    min-width: 1200px;

    &__sidebar {
        position: sticky;
        top: 0;
        height: 100vh;
        flex: 0 0 $sidebar-width;
    }

    &__nav-item {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        padding: 0.625rem 0.75rem;
        border-radius: 6px;
        color: var(--text-color);

        &:hover {
            background-color: var(--surface-100);
        }

        &--active,
        &--active:hover {
            background-color: $eg-c-primary-lighter;
        }
    }

    &__main {
        flex: 1;
        min-width: 0;
        padding: 1.5rem;
    }

    &__content {
        max-width: 1440px;
        margin: 0 auto;
    }
}
</style>
