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
                <MarkdownRenderer :content="section.body" />
            </section>
        </div>
    </NuxtLayout>
</template>

<script lang="ts" setup>
const i18n = useI18n();
const pageTitle = i18n.t('META_RELEASE_NOTES_TITLE');
const content = ref<string>(
    (await import('~/content/release-notes.md?raw')).default,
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
    description: i18n.t('META_RELEASE_NOTES_DESCRIPTION'),
    ogDescription: i18n.t('META_RELEASE_NOTES_DESCRIPTION'),
    ogImage: constants.SITE_DOMAIN + '/image/home-og-image.jpg',
    robots: 'index, follow',
});
</script>
