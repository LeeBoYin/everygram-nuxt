<template>
    <div class="max-w-lg mx-auto">
        <MobileMenuContent
            @open-locale="isOpenLocaleMenu = true"
            @open-theme="isOpenThemeMenu = true"
            @open-install="isOpenInstallSheet = true"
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
    <PwaInstallSheet
        :isOpen="isOpenInstallSheet"
        @close="isOpenInstallSheet = false"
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
const isOpenInstallSheet = ref(false);

useHead({
    title: () => i18n.t('PAGE_MENU'),
});
</script>
