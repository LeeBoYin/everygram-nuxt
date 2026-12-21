<template>
    <div :class="{ 'page--header-hidden': !isNavVisible }">
        <AppHeader class="page-sticky-header">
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
        <UserSettingsDialog />
    </div>
</template>

<script setup lang="ts">
const { isNavVisible } = provideLayoutScrollDirection();
</script>
