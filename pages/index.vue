<template>
    <div :class="{ 'home-page--header-hidden': !isNavVisible }">
        <AppHeader
            class="app-header--home fixed left-0 right-0 transition-colors duration-200"
            :color-reverse="isAtTop"
        >
            <template #actions>
                <UserMenu :color-reverse="isAtTop" />
            </template>
            <template #mobile-actions>
                <div class="-mr-2.5">
                    <UserMobileMenuV2 :color-reverse="isAtTop" />
                </div>
            </template>
        </AppHeader>
        <HomeHero ref="heroRef" @see-key-features="onSeeFeatures" />
        <div
            class="intro bg-eg-brown-200 dark:bg-surface-section"
            ref="introRef"
        >
            <HomeTriangleLine />
            <HomeBrandIconSection class="intro-description lg:px-40">
                <p class="text-color-light">
                    {{ $t('HOME_INTRO_DESCRIPTION') }}
                </p>
            </HomeBrandIconSection>
            <HomeTriangleLine />
        </div>
        <div class="key-features bg-eg-brown-100 dark:bg-surface-ground">
            <HomeTriangleConnectLine reverse />
            <HomeKeyFeature class="key-feature-1">
                <template #title>
                    <i18n-t keypath="HOME_KEY_FEATURE_1_TITLE">
                        <template #keyword>
                            <span class="text-primary">{{
                                $t('HOME_KEY_FEATURE_1_KEYWORD')
                            }}</span>
                        </template>
                    </i18n-t>
                </template>
                <template #description>
                    {{ $t('HOME_KEY_FEATURE_1_DESCRIPTION') }}
                </template>
                <template #preview>
                    <HomeKeyFeaturePreview variant="gears" />
                </template>
            </HomeKeyFeature>
            <HomeTriangleConnectLine />
            <HomeKeyFeature class="key-feature-2" reverse>
                <template #title>
                    <i18n-t keypath="HOME_KEY_FEATURE_2_TITLE">
                        <template #keyword>
                            <span class="text-primary">{{
                                $t('HOME_KEY_FEATURE_2_KEYWORD')
                            }}</span>
                        </template>
                    </i18n-t>
                </template>
                <template #description>
                    {{ $t('HOME_KEY_FEATURE_2_DESCRIPTION') }}
                </template>
                <template #preview>
                    <HomeKeyFeaturePreview variant="trip" />
                </template>
            </HomeKeyFeature>
            <HomeTriangleConnectLine reverse />
            <HomeKeyFeature class="key-feature-3">
                <template #title>
                    <i18n-t keypath="HOME_KEY_FEATURE_3_TITLE">
                        <template #keyword>
                            <span class="text-primary">{{
                                $t('HOME_KEY_FEATURE_3_KEYWORD')
                            }}</span>
                        </template>
                    </i18n-t>
                </template>
                <template #description>
                    {{ $t('HOME_KEY_FEATURE_3_DESCRIPTION') }}
                    <NuxtLink
                        to="/trip-share/68wdPrCDnUbGJ17a53Mp"
                        class="block mt-8 text-left"
                        @click="
                            () =>
                                analyticsUtils.log(
                                    constants.ANALYTICS_EVENTS
                                        .CLICK_TRIP_SHARE_EXAMPLE_BUTTON,
                                )
                        "
                    >
                        <UButton
                            :label="$t('ACTION_SEE_TRIP_SHARE_EXAMPLE')"
                            color="neutral"
                            variant="outline"
                            size="lg"
                            trailing-icon="i-material-symbols-light-arrow-forward-rounded"
                        />
                    </NuxtLink>
                </template>
                <template #preview>
                    <HomeKeyFeaturePreview variant="share" />
                </template>
            </HomeKeyFeature>
            <HomeTriangleConnectLine />
            <HomeBrandIconSection class="are-you-ready">
                <h3 class="text-2xl font-semibold text-color mb-2">
                    {{ $t('HOME_READY_TITLE') }}
                </h3>
                <p class="text-color-light mb-6">
                    {{
                        user
                            ? $t('HOME_READY_DESCRIPTION')
                            : $t('HOME_READY_SIGN_UP_DESCRIPTION')
                    }}
                </p>
                <HomeCtaButton
                    severity="secondary"
                    size="xl"
                    container-name="key-features"
                />
            </HomeBrandIconSection>
            <HomeTriangleLine />
        </div>
        <div class="bg-surface-section">
            <div class="container">
                <div class="grid grid-cols-12 gap-4 py-20">
                    <div class="col-span-12 lg:col-start-2 lg:col-span-10">
                        <h2
                            class="text-2xl lg:text-4xl font-semibold text-color tracking-tight text-center mb-12"
                        >
                            {{ $t('LABEL_ALL_DEVICES_COMPATIBLE') }}
                        </h2>
                        <HomeAllDevicesPreview />
                    </div>
                </div>
            </div>
            <AppFooter />
        </div>
    </div>
    <UserSettingsDialog />
</template>

<script setup lang="ts">
import type { HomeHero } from '#build/components';

// the previews show the default categories, not the ones of the user
provideGearCategories(undefined);
provideConsumableCategories(undefined);
const i18n = useI18n();
const colorMode = useColorMode();
const userStore = useUserStore();
const { user } = storeToRefs(userStore);
const heroRef = ref<InstanceType<typeof HomeHero> | null>(null);
const heroIntersectionObserver = ref<IntersectionObserver | null>(null);
const introRef = ref<HTMLElement | null>(null);
const { isNavVisible, isAtTop } = useScrollDirection();

const onSeeFeatures = () => {
    if (introRef.value) {
        introRef.value.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
        });
    }
};

const isHeroIntersecting = ref(true);

const syncLandingThemeColor = () => {
    const isDark = colorMode.value === 'dark';
    const heroThemeColor = isDark ? '#584d3f' : '#9d8b73';
    const defaultThemeColor = isDark ? '#221f1c' : '#ffffff';
    document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute(
            'content',
            isHeroIntersecting.value ? heroThemeColor : defaultThemeColor,
        );
};

watch(() => colorMode.value, syncLandingThemeColor);

onMounted(() => {
    heroIntersectionObserver.value = new IntersectionObserver(
        ([entry]) => {
            if (!entry) return;
            isHeroIntersecting.value = entry.isIntersecting;
            syncLandingThemeColor();
        },
        {
            threshold: 0.001,
        },
    );
    if (heroRef.value) {
        heroIntersectionObserver.value.observe(heroRef.value.$el);
    }
    analyticsUtils.log(constants.ANALYTICS_EVENTS.VIEW_LANDING_PAGE);
    redirectStandaloneUser();
});

// The home screen app opens the trips page directly. Installs made before
// `start_url` became `/trips` still open here: iOS never updates it.
const redirectStandaloneUser = async () => {
    if (!isStandaloneDisplay()) {
        return;
    }
    const authUser = await waitForAuthReady();
    if (authUser) {
        navigateTo('/gears', { replace: true });
    }
};

onBeforeUnmount(() => {
    if (heroIntersectionObserver.value) {
        heroIntersectionObserver.value.disconnect();
    }
});

useHead({
    link: [
        // add canonical link to avoid query params
        {
            rel: 'canonical',
            href: constants.SITE_DOMAIN,
        },
    ],
});
useSeoMeta({
    title: i18n.t('META_HOME_TITLE'),
    ogTitle: i18n.t('META_HOME_TITLE'),
    description: i18n.t('META_HOME_DESCRIPTION'),
    ogDescription: i18n.t('META_HOME_DESCRIPTION'),
    ogImage: constants.SITE_DOMAIN + '/image/home-og-image.jpg',
    robots: 'index, follow',
    themeColor: '#9d8b73',
});
</script>

<style lang="scss" scoped>
@import '~/assets/theme/_breakpoints.scss';

.app-header--home {
    top: calc(
        var(--sticky-header-offset, var(--app-header-height)) - var(
                --app-header-height
            )
    );
    transition:
        top 0.3s cubic-bezier(0, 0, 0.2, 1),
        background-color 0.2s cubic-bezier(0, 0, 0.2, 1);
}
.home-page--header-hidden {
    --sticky-header-offset: 0px;
}

/* deco images */
@media (min-width: $lg) {
    .intro-description,
    .key-feature-1,
    .key-feature-2,
    .key-feature-3,
    .are-you-ready {
        position: relative;

        > * {
            position: relative;
            z-index: 1;
        }

        &::before {
            content: '';
            position: absolute;
            inset: 0;
            pointer-events: none;
            z-index: 0;
        }
    }
    .intro-description::before {
        background:
            url('/image/deco-poles.png') no-repeat 40px center / 100px,
            url('/image/deco-silverware.png') no-repeat right 40px center /
                100px;
    }
    .key-feature-1::before {
        background: url('/image/deco-merinohat.png') no-repeat left bottom
            120px / 120px;
    }
    .key-feature-2::before {
        background: url('/image/deco-sacks.png') no-repeat right top 120px /
            120px;
    }
    .key-feature-3::before {
        background: url('/image/deco-hat.png') no-repeat left bottom 80px /
            120px;
    }
    .are-you-ready::before {
        background: url('/image/deco-socks.png') no-repeat right 120px bottom /
            120px;
    }
}
</style>

<style lang="scss">
@import '~/assets/theme/_breakpoints.scss';

@media (min-width: $lg) {
    .dark .intro-description::before,
    .dark .key-feature-1::before,
    .dark .key-feature-2::before,
    .dark .key-feature-3::before,
    .dark .are-you-ready::before {
        filter: invert(1);
        opacity: 0.3;
    }
}
</style>
