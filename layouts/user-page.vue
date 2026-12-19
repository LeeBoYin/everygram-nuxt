<template>
    <div :class="{ 'user-page--header-hidden': !isNavVisible }">
        <AppHeader class="sticky user-page__header" seamless-mobile>
            <template #left>
                <NuxtLink
                    :to="'/trips'"
                    class="hidden lg:flex leading-none items-center"
                >
                    <img
                        class="app-header__logo h-5 lg:h-6 w-auto"
                        src="/image/logo-horizontal.svg"
                        alt="App Logo"
                    />
                </NuxtLink>
                <span
                    :class="[
                        'lg:hidden text-base font-semibold text-color truncate transition-all duration-200',
                        showCompactTitle
                            ? 'opacity-100 translate-y-0'
                            : 'opacity-0 translate-y-1 pointer-events-none',
                    ]"
                    :aria-hidden="!showCompactTitle"
                >
                    {{ mobilePageTitle }}
                </span>
            </template>
            <template #navigation>
                <UserNavButtons class="hidden lg:flex" />
            </template>
            <template #actions>
                <UserMenu />
            </template>
            <template #mobile-actions>
                <div
                    id="user-page-mobile-actions-slot"
                    class="flex items-center gap-1"
                ></div>
            </template>
        </AppHeader>
        <div class="page-container pb-24 lg:pb-0">
            <OfflineEmptyState v-if="navigatedWhileOffline" />
            <template v-else>
                <!-- Mobile iOS-style Large Title -->
                <div
                    ref="largeTitleRef"
                    class="lg:hidden flex items-baseline justify-between gap-3 pt-1 pb-4"
                >
                    <h1 class="text-2xl font-bold text-color tracking-tight">
                        {{ mobilePageTitle }}
                    </h1>
                    <div
                        id="user-page-mobile-subtitle-slot"
                        class="shrink-0"
                    ></div>
                </div>
                <slot />
            </template>
        </div>
        <AppFooter />
        <!-- mobile floating bottom tab bar -->
        <nav
            aria-label="Mobile Navigation"
            :inert="!isDockVisible || undefined"
            :class="[
                'lg:hidden fixed left-1/2 -translate-x-1/2 z-40 will-change-transform transition-all duration-300 ease-out',
                isDockVisible
                    ? 'translate-y-0 opacity-100'
                    : 'translate-y-14 opacity-0 pointer-events-none',
            ]"
            style="bottom: max(env(safe-area-inset-bottom, 0px), 0.75rem)"
        >
            <div
                class="surface-glass border border-surface-border rounded-full shadow-[0_4px_16px_rgba(61,53,45,0.12)] p-1.5"
            >
                <UserNavButtons variant="mobile-dock" />
            </div>
        </nav>
        <!-- dialogs available in all user pages -->
        <UserSettingsDialog />
    </div>
</template>

<script setup lang="ts">
const route = useRoute();
const { t } = useI18n();
const { isNavVisible } = useScrollDirection();
const { isKeyboardOpen } = useKeyboardViewport();
const { restoreTabScroll } = useTabScrollMemory();
const { navigatedWhileOffline } = useNetworkStatus();

const isDockVisible = computed(
    () => isNavVisible.value && !isKeyboardOpen.value,
);

const largeTitleRef = ref<HTMLElement | null>(null);
const { isPast: showCompactTitle } = useScrollPastElement(largeTitleRef, {
    topOffsetPx: 56,
});

const mobilePageTitle = computed(() => {
    switch (route.name) {
        case 'trips':
            return t('PAGE_TRIPS');
        case 'gears':
            return t('PAGE_GEARS');
        case 'menu':
            return t('PAGE_MENU');
        default:
            return t('APP_NAME');
    }
});

const nuxtApp = useNuxtApp();
let removePageFinishHook: (() => void) | null = null;

onMounted(() => {
    removePageFinishHook = nuxtApp.hook('page:finish', () => {
        restoreTabScroll(route.path);
    });
});

onBeforeUnmount(() => {
    removePageFinishHook?.();
});
</script>

<style scoped>
.user-page__header {
    top: calc(
        var(--sticky-header-offset, var(--app-header-height)) -
            var(--app-header-height)
    );
    transition: top 0.3s cubic-bezier(0, 0, 0.2, 1);
}
@media (max-width: 1023px) {
    .user-page--header-hidden {
        --sticky-header-offset: 0px;
    }
}
</style>
