<template>
    <BottomSheet :isOpen="isOpen" @close="isOpen = false">
        <MobileMenuContent
            @close="isOpen = false"
            @open-locale="onOpenLocaleMenu"
            @open-theme="onOpenThemeMenu"
            @open-install="onOpenInstallSheet"
        />
    </BottomSheet>
    <PwaInstallSheet
        :isOpen="isOpenInstallSheet"
        @close="isOpenInstallSheet = false"
    />
    <LocaleMenuBottomSheet
        :isOpen="isOpenLocaleMenu"
        show-back
        @back="onBackFromLocaleMenu"
        @close="isOpenLocaleMenu = false"
    />
    <ThemeMenuBottomSheet
        :isOpen="isOpenThemeMenu"
        show-back
        @back="onBackFromThemeMenu"
        @close="isOpenThemeMenu = false"
    />
</template>

<script setup lang="ts">
/** The menu and the sheets it leads to */
const isOpen = defineModel<boolean>('isOpen', { required: true });
const isOpenLocaleMenu = ref(false);
const isOpenThemeMenu = ref(false);
const isOpenInstallSheet = ref(false);

const onOpenInstallSheet = () => {
    isOpen.value = false;
    isOpenInstallSheet.value = true;
};

const onOpenLocaleMenu = () => {
    isOpen.value = false;
    isOpenLocaleMenu.value = true;
};

const onBackFromLocaleMenu = () => {
    isOpenLocaleMenu.value = false;
    isOpen.value = true;
};

const onOpenThemeMenu = () => {
    isOpen.value = false;
    isOpenThemeMenu.value = true;
};

const onBackFromThemeMenu = () => {
    isOpenThemeMenu.value = false;
    isOpen.value = true;
};
</script>
