<template>
    <!-- admin dashboard: desktop only, zh-TW only -->
    <div class="admin-layout bg-surface-ground">
        <aside
            class="admin-layout__sidebar flex flex-col gap-1 p-4 bg-surface-card border-r border-surface-border"
        >
            <div class="px-2 pt-2 pb-6">
                <NuxtLink to="/admin">
                    <img
                        src="/image/logo-horizontal.svg"
                        alt="Everygram"
                        height="24px"
                    />
                </NuxtLink>
                <div class="text-sm text-color-light mt-2">管理後台</div>
            </div>
            <NuxtLink
                v-for="item in navItems"
                :key="item.to"
                :to="item.to"
                class="admin-layout__nav-item"
                exact-active-class="admin-layout__nav-item--active"
            >
                <UIcon
                    :name="item.icon"
                    class="size-6 text-color-light shrink-0"
                />
                <span>{{ item.label }}</span>
            </NuxtLink>
            <NuxtLink to="/gears" class="admin-layout__nav-item mt-auto">
                <UIcon
                    name="i-material-symbols-light-arrow-back-rounded"
                    class="size-6 text-color-light shrink-0"
                />
                <span>回到 Everygram</span>
            </NuxtLink>
        </aside>
        <div class="admin-layout__main">
            <div class="admin-layout__content">
                <div class="flex justify-end items-center gap-4 mb-4">
                    <span class="text-sm text-color-light tabular-nums">
                        最後更新：{{ lastUpdated }}
                    </span>
                    <UButton
                        label="重新計算"
                        color="neutral"
                        variant="outline"
                        size="md"
                        icon="i-material-symbols-light-refresh-rounded"
                        :loading="isRefreshing"
                        @click="refreshStats"
                    />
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
    {
        label: '總覽',
        icon: 'i-material-symbols-light-home-outline-rounded',
        to: '/admin',
    },
    {
        label: '使用者',
        icon: 'i-material-symbols-light-group-outline-rounded',
        to: '/admin/users',
    },
    {
        label: '裝備',
        icon: 'i-material-symbols-light-backpack-outline',
        to: '/admin/gears',
    },
    {
        label: '行程',
        icon: 'i-material-symbols-light-map-outline-rounded',
        to: '/admin/trips',
    },
    {
        label: '趨勢',
        icon: 'i-material-symbols-light-trending-up-rounded',
        to: '/admin/trends',
    },
    {
        label: '事件分析',
        icon: 'i-material-symbols-light-bar-chart-rounded',
        to: '/admin/events',
    },
    {
        label: '效能',
        icon: 'i-material-symbols-light-speed-outline-rounded',
        to: '/admin/performance',
    },
    {
        label: '歷史',
        icon: 'i-material-symbols-light-history-rounded',
        to: '/admin/snapshots',
    },
    ...(isOwner.value
        ? [
              {
                  label: '管理者',
                  icon: 'i-material-symbols-light-admin-panel-settings-outline-rounded',
                  to: '/admin/admins',
              },
          ]
        : []),
]);
</script>

<style scoped lang="scss">
@import '~/assets/theme/_eg-colors.scss';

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
        border-radius: 8px;
        color: var(--text-color);
        transition: background-color 0.15s ease;

        &:hover {
            background-color: var(--color-eg-brown-100);
        }

        &--active,
        &--active:hover {
            background-color: color-mix(
                in srgb,
                var(--color-eg-brown-200) 70%,
                transparent
            );
            font-weight: 500;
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
