<template>
    <button
        type="button"
        @click="isOpenUserMenu = !isOpenUserMenu"
        aria-haspopup="true"
        class="appearance-none border-0 bg-transparent cursor-pointer p-0"
    >
        <UserAvatar :user="user" avatarSize="sm" />
    </button>
    <BottomSheetMenu
        :menuItems="userMenuItems"
        :isOpen="isOpenUserMenu"
        @close="isOpenUserMenu = false"
    />
    <LocaleMenuBottomSheet
        :isOpen="isOpenLocaleMenu"
        @close="isOpenLocaleMenu = false"
    />
</template>

<script setup>
const { localeToLabel, getCurrentLocale } = useLangUtils();
const userStore = useUserStore();
const { user } = storeToRefs(userStore);
const isOpenUserMenu = ref(false);
const isOpenLocaleMenu = ref(false);
const i18n = useI18n();
const { openUserSettingsDialog } = useUserSettingsDialog();

const userMenuItems = computed(() => {
    return [
        {
            label: i18n.t('ACTION_USER_SETTINGS'),
            icon: 'i-material-symbols-light-manage-accounts-outline-rounded',
            command: () => openUserSettingsDialog(),
        },
        {
            label: i18n.t('LABEL_LOCALE_CURRENT', {
                locale: localeToLabel(getCurrentLocale()),
            }),
            icon: 'i-material-symbols-light-translate-rounded',
            command: () => {
                isOpenLocaleMenu.value = true;
            },
        },
        {
            label: i18n.t('ACTION_SIGN_OUT'),
            icon: 'i-material-symbols-light-logout-rounded',
            command: onSignOut,
        },
    ];
});

const onSignOut = async () => {
    await userStore.signOutUser();
    navigateTo('/');
};
</script>
