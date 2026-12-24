<template>
    <div :class="{ 'page--header-hidden': !isNavVisible }">
        <AppHeader class="page-sticky-header" seamless-mobile>
            <template #left>
                <NuxtLink
                    :to="shouldUseHistoryBack ? undefined : backButton.parent"
                    @click="shouldUseHistoryBack && $router.back()"
                >
                    <UButton
                        class="lg:hidden -ml-2.5"
                        color="neutral"
                        variant="ghost"
                        size="lg"
                        square
                        :aria-label="backButton.label"
                        icon="i-material-symbols-light-arrow-back-rounded"
                    />
                    <UButton
                        class="hidden lg:inline-flex -ml-4"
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
        <div class="page-body">
            <div class="page-container">
                <OfflineEmptyState v-if="navigatedWhileOffline" />
                <slot v-else />
            </div>
            <AppFooter />
        </div>
        <!-- dialogs available in all sub pages -->
        <UserSettingsDialog />
    </div>
</template>

<script setup lang="ts">
const route = useRoute();
const { isLargeScreen } = useDeviceMeta();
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
        case 'gear-categories':
            // back to the import which suggests to set up categories first
            if (previousRoutePath.value?.startsWith('/import-gears-from-')) {
                return {
                    label: i18n.t('ACTION_BACK'),
                    parent: previousRoutePath.value,
                };
            }
            // from the menu tab on mobile, from the gears on desktop
            return isLargeScreen.value
                ? { label: i18n.t('ACTION_BACK_TO_GEARS'), parent: '/gears' }
                : { label: i18n.t('ACTION_BACK_TO_MENU'), parent: '/menu' };
        case 'gears-editor':
            return {
                label: i18n.t('ACTION_BACK_TO_GEARS'),
                parent: '/gears',
            };
        case 'import-gears-from-lighterpack':
        case 'import-gears-from-csv':
            if (route.query.step === 'select') {
                return {
                    label: i18n.t('ACTION_PREVIOUS_STEP'),
                    parent: route.path,
                };
            }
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
// A step of the same page is always opened from that page.
const shouldUseHistoryBack = computed(
    () =>
        backButton.value.parent === route.path ||
        (hasLastVisited.value &&
            previousRoutePath.value === backButton.value.parent),
);
</script>
