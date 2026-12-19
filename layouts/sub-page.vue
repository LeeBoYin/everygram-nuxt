<template>
    <div :class="{ 'sub-page--header-hidden': !isNavVisible }">
        <AppHeader class="sticky sub-page__header" seamless-mobile>
        <template #left>
            <NuxtLink
                :to="shouldUseHistoryBack ? undefined : backButton.parent"
                @click="shouldUseHistoryBack && $router.back()"
            >
                <UButton
                    class="lg:hidden"
                    color="neutral"
                    variant="ghost"
                    size="lg"
                    square
                    :aria-label="backButton.label"
                    icon="i-material-symbols-light-arrow-back-rounded"
                />
                <UButton
                    class="hidden lg:inline-flex"
                    :label="backButton.label"
                    color="neutral"
                    variant="ghost"
                    icon="i-material-symbols-light-arrow-back-rounded"
                />
            </NuxtLink>
        </template>
        <template #navigation>
            <div
                id="app-header-navigation-slot"
                class="min-w-0 max-w-full flex items-center justify-center"
            ></div>
        </template>
        <template #actions>
            <UserMenu />
        </template>
        <template #mobile-actions>
            <div
                id="app-header-mobile-actions-slot"
                class="min-w-11 flex items-center justify-end"
            ></div>
        </template>
    </AppHeader>
    <div class="page-container">
        <OfflineEmptyState v-if="navigatedWhileOffline" />
        <slot v-else />
    </div>
    <AppFooter />
        <!-- dialogs available in all sub pages -->
        <UserSettingsDialog />
    </div>
</template>

<script setup lang="ts">
const route = useRoute();
const { hasLastVisited, previousRoutePath } = useNavigation();
const { isNavVisible } = useScrollDirection();
const { navigatedWhileOffline } = useNetworkStatus();

const i18n = useI18n();
const backButton = computed<{ label: string; parent: string }>(() => {
    switch (route.name) {
        case 'trip-id':
            return {
                label: i18n.t('ACTION_BACK_TO_TRIPS'),
                parent: '/trips',
            };
        case 'trip-id-packing':
            return {
                label: i18n.t('ACTION_BACK_TO_TRIP'),
                parent: `/trip/${route.params.id}`,
            };
        case 'archived-gears':
            return {
                label: i18n.t('ACTION_BACK_TO_GEARS'),
                parent: '/gears',
            };
        case 'gears-editor':
            return {
                label: i18n.t('ACTION_BACK_TO_GEARS'),
                parent: '/gears',
            };
        case 'import-gears-from-lighterpack':
            return {
                label: i18n.t('ACTION_BACK_TO_GEARS'),
                parent: '/gears',
            };
        default:
            return {
                label: i18n.t('ACTION_BACK'),
                parent: previousRoutePath.value || '/',
            };
    }
});

// Only pop browser history when the previous page actually matches the
// logical parent; otherwise navigating directly avoids back-button loops
// (e.g. /trips -> /trip/:id/packing -> /trip/:id -> back to /trips).
const shouldUseHistoryBack = computed(
    () =>
        hasLastVisited.value &&
        previousRoutePath.value === backButton.value.parent,
);
</script>

<style scoped>
.sub-page__header {
    top: calc(
        var(--sticky-header-offset, var(--app-header-height)) -
            var(--app-header-height)
    );
    transition: top 0.3s cubic-bezier(0, 0, 0.2, 1);
}
@media (max-width: 1023px) {
    .sub-page--header-hidden {
        --sticky-header-offset: 0px;
    }
}
</style>
