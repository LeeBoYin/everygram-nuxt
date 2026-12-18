<template>
    <div :class="{ 'user-page--header-hidden': !isNavVisible }">
        <AppHeader
            class="sticky user-page__header"
        >
            <template #left>
                <NuxtLink :to="'/trips'" class="leading-none flex items-center">
                    <img
                        class="app-header__logo h-5 lg:h-6 w-auto"
                        src="/image/logo-horizontal.svg"
                        alt="App Logo"
                    />
                </NuxtLink>
            </template>
        <template #navigation>
            <UserNavButtons class="hidden lg:flex" />
        </template>
        <template #actions>
            <UserMenu />
        </template>
        <template #mobile-actions>
            <UserMobileMenuV2 />
        </template>
    </AppHeader>
    <div class="page-container pb-24 lg:pb-0">
        <slot />
    </div>
    <AppFooter />
    <!-- mobile floating bottom tab bar -->
    <Transition
        enter-active-class="transition duration-200 ease-out"
        enter-from-class="opacity-0 scale-95"
        enter-to-class="opacity-100 scale-100"
        leave-active-class="transition duration-200 ease-in"
        leave-from-class="opacity-100 scale-100"
        leave-to-class="opacity-0 scale-95"
    >
        <nav
            v-show="isNavVisible"
            aria-label="Mobile Navigation"
            class="lg:hidden fixed bottom-2 left-1/2 -translate-x-1/2 z-40"
            style="margin-bottom: env(safe-area-inset-bottom, 0px)"
        >
            <div
                class="surface-glass border border-surface-border rounded-2xl shadow-[0_2px_6px_rgba(61,53,45,0.08)] p-1.5"
            >
                <UserNavButtons variant="mobile-dock" />
            </div>
        </nav>
    </Transition>
        <!-- dialogs available in all user pages -->
        <UserSettingsDialog />
    </div>
</template>

<script setup lang="ts">
const { isNavVisible } = useScrollDirection();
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
