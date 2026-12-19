<template>
    <div class="max-w-lg mx-auto">
        <MobileMenuContent
            @open-locale="isOpenLocaleMenu = true"
            @open-theme="isOpenThemeMenu = true"
        />
    </div>
    <LocaleMenuBottomSheet
        :isOpen="isOpenLocaleMenu"
        @close="isOpenLocaleMenu = false"
    />
    <ThemeMenuBottomSheet
        :isOpen="isOpenThemeMenu"
        @close="isOpenThemeMenu = false"
    />
</template>

<script setup lang="ts">
definePageMeta({
    middleware: ['auth-guard'],
    layout: 'user-page',
});

const i18n = useI18n();
const isOpenLocaleMenu = ref(false);
const isOpenThemeMenu = ref(false);

useHead({
    title: () => i18n.t('PAGE_MENU'),
});
</script>
