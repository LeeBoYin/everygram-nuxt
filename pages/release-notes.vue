<template>
    <NuxtLayout name="doc-page" :title="pageTitle" :card="false">
        <div class="flex flex-col gap-6">
            <section
                v-for="section in yearSections"
                :key="section.year"
                class="bg-surface-card rounded-xl p-6 lg:p-10"
            >
                <h2 class="text-xl font-semibold text-color mb-6">
                    {{ section.year }}
                </h2>
                <MarkdownRenderer
                    :content="section.body"
                    class="release-notes-body"
                />
            </section>
        </div>
    </NuxtLayout>
</template>

<script lang="ts" setup>
const i18n = useI18n();
const pageTitle = computed(() => i18n.t('META_RELEASE_NOTES_TITLE'));
const contents: Record<Locale, string> = {
    en: (await import('~/content/release-notes-en.md?raw')).default,
    'zh-tw': (await import('~/content/release-notes-zh-tw.md?raw')).default,
    ja: (await import('~/content/release-notes-ja.md?raw')).default,
    ko: (await import('~/content/release-notes-ko.md?raw')).default,
};
const content = computed(
    () => contents[i18n.locale.value as Locale] ?? contents.en,
);

const yearSections = computed(() =>
    content.value
        .split(/^## /m)
        .filter(Boolean)
        .map((block) => {
            const newlineIdx = block.indexOf('\n');
            if (newlineIdx === -1) {
                return { year: block.trim(), body: '' };
            }
            return {
                year: block.slice(0, newlineIdx).trim(),
                body: block.slice(newlineIdx + 1).trim(),
            };
        }),
);

useSeoMeta({
    title: pageTitle,
    ogTitle: pageTitle,
    description: () => i18n.t('META_RELEASE_NOTES_DESCRIPTION'),
    ogDescription: () => i18n.t('META_RELEASE_NOTES_DESCRIPTION'),
    ogImage: constants.SITE_DOMAIN + '/image/home-og-image.jpg',
    robots: 'index, follow',
});
</script>

<style scoped>
.release-notes-body :deep(h3) {
    margin-top: 2rem;
    margin-bottom: 0.75rem;
}

.release-notes-body :deep(h3:first-child) {
    margin-top: 0;
}

.release-notes-body :deep(ul) {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
}

.release-notes-body :deep(li) {
    font-size: 0.875rem;
    line-height: 1.75;
    color: var(--text-color-light);
}

.release-notes-body :deep(li > strong) {
    display: inline-block;
    margin-bottom: 0.125rem;
    font-size: 1rem;
    line-height: 1.5rem;
    font-weight: 600;
    color: var(--text-color);
}
</style>
