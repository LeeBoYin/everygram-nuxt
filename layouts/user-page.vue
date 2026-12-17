<template>
    <AppHeader class="sticky">
        <template #left>
            <NuxtLink :to="'/trips'" class="leading-none flex items-center">
                <picture class="flex items-center">
                    <source
                        :media="`(min-width: ${constants.BREAK_POINTS.lg}px)`"
                        :srcset="'/image/logo-horizontal.svg'"
                    />
                    <img
                        class="app-header__logo h-7 lg:h-6 w-auto"
                        :src="'/image/brand-icon.svg'"
                        alt="App Logo"
                    />
                </picture>
            </NuxtLink>
        </template>
        <template #navigation>
            <UserNavButtons />
        </template>
        <template #actions>
            <UserMenu />
        </template>
        <template #mobile-actions>
            <UserMobileMenuV2 />
        </template>
    </AppHeader>
    <div class="page-container">
        <slot />
    </div>
    <AppFooter />
    <!-- dialogs available in all user pages -->
    <UserSettingsDialog />
</template>
