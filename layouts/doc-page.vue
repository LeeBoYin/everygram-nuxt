<template>
    <div :class="{ 'doc-page--header-hidden': !isNavVisible }">
        <AppHeader class="sticky doc-page__header">
            <template #actions>
                <UserMenu />
            </template>
            <template #mobile-actions>
                <UserMobileMenuV2 />
            </template>
        </AppHeader>
        <div class="page-container">
            <div class="grid grid-cols-12 gap-4">
                <div
                    :class="[
                        'flex flex-col gap-8',
                        'col-span-12 lg:col-span-10 lg:col-start-2',
                    ]"
                >
                    <div
                        :class="[
                            'doc-page-banner',
                            'flex items-center justify-start',
                            'rounded-xl',
                        ]"
                    >
                        <h1
                            class="px-4 lg:px-12 text-2xl lg:text-3xl font-semibold text-color"
                        >
                            {{ title }}
                        </h1>
                    </div>
                    <div
                        v-if="card"
                        class="bg-surface-card rounded-xl p-6 lg:p-10"
                    >
                        <slot />
                    </div>
                    <slot v-else />
                </div>
            </div>
        </div>
        <AppFooter />
        <UserSettingsDialog />
    </div>
</template>

<script lang="ts" setup>
withDefaults(
    defineProps<{
        title?: string;
        card?: boolean;
    }>(),
    {
        title: undefined,
        card: true,
    },
);

const { isNavVisible } = useScrollDirection();
</script>

<style lang="scss">
.doc-page__header {
    top: calc(
        var(--sticky-header-offset, var(--app-header-height)) -
            var(--app-header-height)
    );
    transition: top 0.3s cubic-bezier(0, 0, 0.2, 1);
}
@media (max-width: 1023px) {
    .doc-page--header-hidden {
        --sticky-header-offset: 0px;
    }
}
.doc-page-banner {
    background-color: var(--color-eg-brown-200);
    background-image:
        url('/image/doc-page-banner-pattern.png'),
        url('/image/doc-page-banner-bg.png');
    background-position:
        top left,
        center right;
    background-repeat: repeat, no-repeat;
    background-size:
        auto,
        auto 100%;
    height: 160px;
}
</style>
