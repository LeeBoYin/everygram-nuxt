<template>
    <div :class="{ 'page--header-hidden': !isNavVisible }">
        <AppHeader class="page-sticky-header">
            <template v-if="user" #left>
                <NuxtLink to="/gears">
                    <UButton
                        class="-ml-4"
                        color="neutral"
                        variant="ghost"
                        size="lg"
                        icon="i-material-symbols-light-arrow-back-rounded"
                        :label="$t('ACTION_BACK_TO_MY_EVERYGRAM')"
                    />
                </NuxtLink>
            </template>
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
        <div class="page-container">
            <slot />
        </div>
        <AppFooter />
        <UserSettingsDialog />
    </div>
</template>

<script setup lang="ts">
const { isNavVisible } = provideLayoutScrollDirection();
const userStore = useUserStore();
const { user } = storeToRefs(userStore);
</script>
