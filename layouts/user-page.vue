<template>
    <div :class="{ 'user-page--header-hidden': !isNavVisible }">
        <AppHeader
            class="sticky user-page__header"
        >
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
                <h1
                    class="lg:hidden text-lg font-semibold text-color truncate"
                >
                    {{ mobilePageTitle }}
                </h1>
            </template>
        <template #navigation>
            <UserNavButtons class="hidden lg:flex" />
        </template>
        <template #actions>
            <UserMenu />
        </template>
    </AppHeader>
    <div class="page-container pb-24 lg:pb-0">
        <slot />
    </div>
    <AppFooter />
    <!-- mobile floating bottom tab bar -->
    <nav
        aria-label="Mobile Navigation"
        :class="[
            'lg:hidden fixed bottom-2 left-1/2 -translate-x-1/2 z-40 transition-all duration-300 ease-out',
            isNavVisible
                ? 'translate-y-0 opacity-100'
                : 'translate-y-14 opacity-0 pointer-events-none',
        ]"
        style="margin-bottom: env(safe-area-inset-bottom, 0px)"
    >
        <div
            class="surface-glass border border-surface-border rounded-2xl shadow-[0_2px_6px_rgba(61,53,45,0.08)] p-1.5"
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
