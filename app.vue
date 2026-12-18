<template>
    <UApp
        :toaster="{ position: 'top-center' }"
        :tooltip="{ delayDuration: 0 }"
    >
        <NuxtLayout>
            <NuxtPage />
        </NuxtLayout>
        <AppConfirmDialog />
        <GearCardDialog />
    </UApp>
</template>

<script setup lang="ts">
const i18n = useI18n();
const colorMode = useColorMode();
useHead({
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
            content: () => (colorMode.value === 'dark' ? '#221f1c' : '#ffffff'),
        },
    ],
});
</script>
