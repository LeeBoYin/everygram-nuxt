<template>
    <div :class="{ 'doc-page--header-hidden': !isNavVisible }">
        <AppHeader class="sticky doc-page__header" seamless-mobile>
            <template #left>
                <NuxtLink
                    :to="user ? '/gears' : '/'"
                    class="hidden lg:flex items-center"
                >
                    <img
                        class="app-header__logo h-5 lg:h-6 w-auto"
                        src="/image/logo-horizontal.svg"
                        alt="App Logo"
                    />
                </NuxtLink>
                <NuxtLink
                    :to="hasLastVisited ? undefined : fallbackBackPath"
                    class="lg:hidden"
                    @click="hasLastVisited && $router.back()"
                >
                    <UButton
                        color="neutral"
                        variant="ghost"
                        size="lg"
                        square
                        :aria-label="$t('ACTION_BACK')"
                        icon="i-material-symbols-light-arrow-back-rounded"
                    />
                </NuxtLink>
            </template>
            <template #navigation>
                <div
                    :class="[
                        'lg:hidden text-base font-semibold text-color truncate px-1 transition-all duration-200',
                        isPastTitle
                            ? 'opacity-100 translate-y-0'
                            : 'opacity-0 translate-y-1 pointer-events-none',
                    ]"
                    :aria-hidden="!isPastTitle"
                >
                    {{ title }}
                </div>
            </template>
            <template #actions>
                <UserMenu />
            </template>
            <template #mobile-actions>
                <div class="min-w-11" />
            </template>
        </AppHeader>
        <div class="page-container">
            <div class="grid grid-cols-12 gap-4">
                <div
                    :class="[
                        'flex flex-col gap-4 lg:gap-8',
                        'col-span-12 lg:col-span-10 lg:col-start-2',
                    ]"
                >
                    <div
                        ref="mobileTitleRef"
                        :class="[
                            'doc-page-banner',
                            'flex items-center justify-start',
                            'lg:rounded-xl',
                        ]"
                    >
                        <h1
                            class="relative z-1 pt-1 lg:pt-0 lg:px-12 text-2xl lg:text-3xl font-bold lg:font-semibold tracking-tight lg:tracking-normal text-color"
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

const userStore = useUserStore();
const { user } = storeToRefs(userStore);
const { hasLastVisited } = useNavigation();
const { isNavVisible } = useScrollDirection();
const mobileTitleRef = ref<HTMLElement | null>(null);
const { isPast: isPastTitle } = useScrollPastElement(mobileTitleRef, {
    topOffsetPx: 56,
});

const fallbackBackPath = computed(() => (user.value ? '/gears' : '/'));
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
    position: relative;
}
@media (min-width: 1024px) {
    .doc-page-banner {
        overflow: hidden;
        background-color: var(--color-eg-brown-200);
        height: 160px;

        &::before {
            content: '';
            position: absolute;
            inset: 0;
            pointer-events: none;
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
        }
    }
    .dark .doc-page-banner {
        background-color: var(--surface-subtle);
        border: 1px solid var(--surface-border);

        &::before {
            filter: invert(1);
            opacity: 0.22;
        }
    }
}
</style>
