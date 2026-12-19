<template>
    <UApp
        :toaster="{ position: 'top-center' }"
        :tooltip="{ delayDuration: 0 }"
    >
        <NuxtLayout :transition="layoutTransition">
            <NuxtPage :transition="pageTransition" />
        </NuxtLayout>
        <OfflineBanner />
        <AppConfirmDialog />
        <GearCardDialog />
    </UApp>
</template>

<script setup lang="ts">
import type { TransitionProps } from 'vue';

const i18n = useI18n();
const colorMode = useColorMode();
const layoutTransition = useState<TransitionProps | false>(
    'eg-layout-transition',
    () => false,
);
const pageTransition = useState<TransitionProps | false>(
    'eg-page-transition',
    () => false,
);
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
            name: 'theme-color',
            content: () => (colorMode.value === 'dark' ? '#141210' : '#f7f6f3'),
        },
    ],
});
</script>
