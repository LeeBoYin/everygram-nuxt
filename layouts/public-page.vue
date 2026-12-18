<template>
    <div :class="{ 'public-page--header-hidden': !isNavVisible }">
        <AppHeader class="sticky public-page__header">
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
const { isNavVisible } = useScrollDirection();
</script>

<style scoped>
.public-page__header {
    top: calc(
        var(--sticky-header-offset, var(--app-header-height)) -
            var(--app-header-height)
    );
    transition: top 0.3s cubic-bezier(0, 0, 0.2, 1);
}
@media (max-width: 1023px) {
    .public-page--header-hidden {
        --sticky-header-offset: 0px;
    }
}
</style>
