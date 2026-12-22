<template>
    <NuxtLayout name="doc-page" :title="pageTitle">
        <MarkdownRenderer :content="content" />
    </NuxtLayout>
</template>

<script lang="ts" setup>
const route = useRoute();
const i18n = useI18n();

// Links with a locale (e.g. `/terms/zh-tw`) switch to it, then drop it from
// the URL so that the page follows the current locale like every other page
const localeParam = route.params.locale as Locale | undefined;
if (localeParam) {
    if (!constants.LOCALES.includes(localeParam)) {
        throw createError({
            statusCode: 404,
        });
    }
    await i18n.setLocale(localeParam);
    await navigateTo('/terms', { replace: true });
}

const pageTitle = computed(() => i18n.t('META_TERMS_TITLE'));
const contents: Record<Locale, string> = {
    en: (await import('~/content/terms-en.md?raw')).default,
    'zh-tw': (await import('~/content/terms-zh-tw.md?raw')).default,
    ja: (await import('~/content/terms-ja.md?raw')).default,
    ko: (await import('~/content/terms-ko.md?raw')).default,
};
const content = computed(
    () => contents[i18n.locale.value as Locale] ?? contents.en,
);

useSeoMeta({
    title: pageTitle,
    ogTitle: pageTitle,
    description: () => i18n.t('META_TERMS_DESCRIPTION'),
    ogDescription: () => i18n.t('META_TERMS_DESCRIPTION'),
    ogImage: constants.SITE_DOMAIN + '/image/home-og-image.jpg',
    robots: 'index, follow',
});
</script>
