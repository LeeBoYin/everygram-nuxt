<template>
    <div :class="{ 'page--header-hidden': !isNavVisible }">
        <AppHeader class="page-sticky-header" seamless-mobile>
            <template #left>
                <NuxtLink
                    :to="'/gears'"
                    class="hidden lg:flex leading-none items-center"
                >
                    <img
                        class="app-header__logo h-5 lg:h-6 w-auto"
                        src="/image/logo-horizontal.svg"
                        alt="App Logo"
                    />
                </NuxtLink>
                <!-- the title takes its place while scrolling. The other pages
                     have enough in their header already. -->
                <div class="lg:hidden grid items-center min-w-0">
                    <img
                        v-if="route.name === 'menu'"
                        :class="[
                            'app-header__logo col-start-1 row-start-1 h-5 w-auto transition-opacity duration-200',
                            { 'opacity-0': showCompactTitle },
                        ]"
                        src="/image/logo-horizontal.svg"
                        alt="Everygram"
                    />
                    <span
                        :class="[
                            'col-start-1 row-start-1 text-base font-semibold text-color truncate transition-all duration-200',
                            showCompactTitle
                                ? 'opacity-100 translate-y-0'
                                : 'opacity-0 translate-y-1 pointer-events-none',
                        ]"
                        :aria-hidden="!showCompactTitle"
                    >
                        {{ mobilePageTitle }}
                    </span>
                </div>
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
        <div class="page-body">
            <div class="page-container pb-[90px] lg:pb-0">
                <OfflineEmptyState v-if="navigatedWhileOffline" />
                <template v-else>
                    <!-- Mobile iOS-style Large Title -->
                    <div
                        ref="largeTitleRef"
                        class="lg:hidden flex items-baseline justify-between gap-3 pt-1 pb-4"
                    >
                        <h1
                            class="text-2xl font-bold text-color tracking-tight"
                        >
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
        </div>
        <!-- mobile floating bottom tab bar -->
        <nav
            aria-label="Mobile Navigation"
            :inert="!isDockVisible || undefined"
            :class="[
                'user-page__mobile-dock lg:hidden z-40',
                { 'user-page__mobile-dock--hidden': !isDockVisible },
            ]"
        >
            <div
                class="surface-glass border border-surface-border rounded-full shadow-[0_4px_16px_rgba(61,53,45,0.12)] p-1.5"
            >
                <UserNavButtons variant="mobile-dock" />
            </div>
        </nav>
        <!-- dialogs available in all user pages -->
    </div>
</template>

<script setup lang="ts">
const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const { isNavVisible } = useScrollDirection();
const { isKeyboardOpen } = useKeyboardViewport();
const { saveCurrentTabScroll, restoreTabScroll } = useTabScrollMemory();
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
let removeBeforeEachGuard: (() => void) | null = null;
let removePageFinishHook: (() => void) | null = null;

onMounted(() => {
    removeBeforeEachGuard = router.beforeEach((to, from) => {
        if (to.path !== from.path) {
            saveCurrentTabScroll(from.path);
        }
    });
    removePageFinishHook = nuxtApp.hook('page:finish', () => {
        restoreTabScroll(route.path);
    });
});

onBeforeUnmount(() => {
    removeBeforeEachGuard?.();
    removePageFinishHook?.();
});
</script>

<style scoped>
.user-page__mobile-dock {
    position: fixed;
    left: 16px;
    right: 16px;
    bottom: 16px;
    margin-inline: auto;
    width: fit-content;
    max-width: calc(100vw - 32px);
    border-radius: 9999px;
    translate: 0 0;
    will-change: translate;
    transition:
        translate 300ms ease-out,
        opacity 300ms ease-out;
}

.user-page__mobile-dock--hidden {
    translate: 0 calc(100% + 16px + env(safe-area-inset-bottom, 0px));
    opacity: 0;
    pointer-events: none;
}
</style>
