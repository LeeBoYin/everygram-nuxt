<template>
    <NuxtLayout name="doc-page" :title="pageTitle">
        <MarkdownRenderer :content="content" />
    </NuxtLayout>
</template>

<script lang="ts" setup>
const route = useRoute();
const i18n = useI18n();

// Links with a locale (e.g. `/privacy/zh-tw`) switch to it, then drop it from
// the URL so that the page follows the current locale like every other page
const localeParam = route.params.locale as Locale | undefined;
if (localeParam) {
    if (!constants.LOCALES.includes(localeParam)) {
        throw createError({
            statusCode: 404,
        });
    }
    await i18n.setLocale(localeParam);
    await navigateTo('/privacy', { replace: true });
}

const pageTitle = computed(() => i18n.t('META_PRIVACY_TITLE'));
const contents: Record<Locale, string> = {
    en: (await import('~/content/privacy-en.md?raw')).default,
    'zh-tw': (await import('~/content/privacy-zh-tw.md?raw')).default,
    ja: (await import('~/content/privacy-ja.md?raw')).default,
    ko: (await import('~/content/privacy-ko.md?raw')).default,
};
const content = computed(
    () => contents[i18n.locale.value as Locale] ?? contents.en,
);

useSeoMeta({
    title: pageTitle,
    ogTitle: pageTitle,
    description: () => i18n.t('META_PRIVACY_DESCRIPTION'),
    ogDescription: () => i18n.t('META_PRIVACY_DESCRIPTION'),
    ogImage: constants.SITE_DOMAIN + '/image/home-og-image.jpg',
    robots: 'index, follow',
});
</script>
