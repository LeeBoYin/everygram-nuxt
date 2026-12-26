<template>
    <UApp :toaster="{ position: 'top-center' }" :tooltip="{ delayDuration: 0 }">
        <div
            :class="{
                'eg-push-enter': navTransition === 'push',
                'eg-pop-enter': navTransition === 'pop',
            }"
        >
            <NuxtLayout>
                <NuxtPage />
            </NuxtLayout>
        </div>
        <OfflineBanner />
        <LazyPendingEditsDialog v-if="hasPendingEdits" />
        <AppStatusChip />
        <AppUpdatePrompt />
        <AppConfirmDialog />
        <SignInCover />
        <LazyGearCardDialog />
        <LazyExportGearsDialog />
        <LazyUserSettingsDialog v-if="hasOpenedUserSettings" />
    </UApp>
</template>

<script setup lang="ts">
const i18n = useI18n();
const { hasOpened: hasPendingEdits } = usePendingEditsDialog();
const { hasOpened: hasOpenedUserSettings } = useUserSettingsDialog();
const colorMode = useColorMode();
const navTransition = useState<'push' | 'pop' | null>(
    'eg-nav-transition',
    () => null,
);

const themeColorHex = computed(() =>
    colorMode.value === 'dark' ? '#141210' : '#f7f6f3',
);

// iOS standalone PWA ignores in-place attribute mutations on `<meta name="theme-color">`
// in some WebKit versions; replacing the tag forces a status bar repaint on theme switch.
const syncStatusBarThemeColor = (hex: string) => {
    if (!import.meta.client) return;
    document.documentElement.style.backgroundColor = hex;
    const existing = document.querySelectorAll('meta[name="theme-color"]');
    existing.forEach((el) => el.remove());
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.content = hex;
    document.head.appendChild(meta);
};

onMounted(() => {
    watch(
        themeColorHex,
        (hex) => {
            syncStatusBarThemeColor(hex);
        },
        { immediate: true },
    );
});
useHead({
    htmlAttrs: {
        lang: () =>
            i18n.locale.value === 'zh-tw' ? 'zh-Hant-TW' : i18n.locale.value,
    },
    titleTemplate: (pageTitle) => {
        return pageTitle
            ? `${pageTitle} | ${i18n.t('APP_NAME')}`
            : i18n.t('APP_NAME');
    },
    meta: [
        {
            name: 'keywords',
            content: () => i18n.t('META_KEYWORDS'),
        },
        {
            key: 'theme-color',
            name: 'theme-color',
            content: () => themeColorHex.value,
        },
    ],
});
</script>
