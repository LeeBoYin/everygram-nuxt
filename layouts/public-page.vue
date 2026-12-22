<template>
    <div
        :class="[
            'public-page relative min-h-screen',
            {
                'page--header-hidden':
                    !isNavVisible && !hideHeader && !headerPending,
                'public-page--grid-bg': isTripShareRoute,
            },
        ]"
    >
        <div id="public-page-top-banner-slot" class="sticky top-0 z-50" />
        <div
            v-if="headerPending"
            class="sticky top-0 z-50 w-full bg-surface-card border-b border-surface-border"
            style="height: var(--app-header-height)"
            aria-hidden="true"
        >
            <div
                class="h-full mx-auto flex items-center justify-between gap-4 animate-eg-skeleton"
                style="
                    max-width: var(--max-page-width);
                    padding: 0 var(--page-container-padding);
                "
            >
                <USkeleton
                    class="h-5 w-28 rounded-md animate-none bg-surface-subtle"
                />
                <div class="flex items-center gap-2.5">
                    <USkeleton
                        class="h-8 w-20 rounded-lg hidden sm:block animate-none bg-surface-subtle"
                    />
                    <USkeleton
                        class="size-8 rounded-full animate-none bg-surface-subtle"
                    />
                </div>
            </div>
        </div>
        <AppHeader v-else-if="!hideHeader" class="page-sticky-header">
            <template #actions>
                <div class="flex items-center gap-3">
                    <div
                        id="public-page-desktop-actions-slot"
                        class="flex items-center gap-2"
                    />
                    <UserMenu />
                </div>
            </template>
            <template #mobile-actions>
                <div class="flex items-center gap-1.5 -mr-2.5">
                    <div
                        id="public-page-mobile-actions-slot"
                        class="flex items-center gap-1.5"
                    />
                    <UserMobileMenuV2 />
                </div>
            </template>
        </AppHeader>
        <div class="page-container relative z-1">
            <slot />
        </div>
        <AppFooter class="relative z-1" />
        <UserSettingsDialog />
    </div>
</template>

<script setup lang="ts">
const route = useRoute();
const { isNavVisible } = provideLayoutScrollDirection();

const userStore = useUserStore();
const { user, isAuthReady } = storeToRefs(userStore);
const userTripsStore = useUserTripsStore();
const { tripMap, isFetchingTrips } = storeToRefs(userTripsStore);

const isTripShareRoute = computed(() => route.path.startsWith('/trip-share/'));
const tripShareId = computed(() =>
    isTripShareRoute.value ? String(route.params.id || '') : '',
);
const isTripShareOwner = computed(() => {
    if (!isTripShareRoute.value || !tripShareId.value || !user.value) {
        return false;
    }
    const trip = tripMap.value?.[tripShareId.value];
    return trip ? trip.role[user.value.uid] === constants.ROLES.OWNER : false;
});

const hideHeader = computed(() => isTripShareOwner.value);
const headerPending = computed(
    () =>
        isTripShareRoute.value &&
        !isTripShareOwner.value &&
        (!isAuthReady.value ||
            (Boolean(user.value) &&
                !tripMap.value?.[tripShareId.value] &&
                isFetchingTrips.value)),
);
</script>

<style lang="scss">
body.public-trip-share-body {
    background-color: var(--color-eg-brown-200);
}

.dark body.public-trip-share-body {
    background-color: var(--surface-ground);
}

.public-page--grid-bg {
    &::before {
        content: '';
        position: fixed;
        inset: 0;
        pointer-events: none;
        z-index: 0;
        background-image: url('/image/doc-page-banner-pattern.png');
        background-repeat: repeat;
        background-position: top left;
        background-size: 64px 64px;
        opacity: 1;
    }
}

// phones: cards fill the width, so the grid only adds noise
@media (max-width: 639.98px) {
    .public-page--grid-bg::before {
        display: none;
    }
}

.dark .public-page--grid-bg::before {
    opacity: 0.22;
}
</style>
