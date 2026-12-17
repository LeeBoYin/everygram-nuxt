<template>
    <UDropdownMenu :items="dropdownItems" :content="{ align: 'end' }">
        <UButton
            type="button"
            color="neutral"
            variant="ghost"
            aria-haspopup="true"
            aria-controls="user-menu"
            class="text-color"
        >
            <div class="user-menu flex gap-2 items-center w-full">
                <UserLabel v-if="user" :user="user" avatarSize="sm" />
                <UIcon
                    name="i-material-symbols-light-keyboard-arrow-down-rounded"
                    class="size-5 text-color-lighter shrink-0"
                />
            </div>
        </UButton>
    </UDropdownMenu>
    <LocaleMenuDialog
        :isOpen="isOpenLocaleMenu"
        @close="isOpenLocaleMenu = false"
    />
</template>

<script setup>
const { localeToLabel, getCurrentLocale } = useLangUtils();
const i18n = useI18n();
const userStore = useUserStore();
const { user } = storeToRefs(userStore);

const onSignOut = async () => {
    await userStore.signOutUser();
    navigateTo('/');
};

const isOpenLocaleMenu = ref(false);
const { openUserSettingsDialog } = useUserSettingsDialog();
const { isAdmin } = useAdminRole();

const items = computed(() => [
    // the admin dashboard is zh-TW only, so is its entry
    ...(isAdmin.value
        ? [
              {
                  label: '管理後台',
                  icon: 'i-material-symbols-light-admin-panel-settings-outline-rounded',
                  onSelect: () => navigateTo('/admin'),
              },
          ]
        : []),
    {
        label: i18n.t('ACTION_USER_SETTINGS'),
        icon: 'i-material-symbols-light-manage-accounts-outline-rounded',
        onSelect: () => openUserSettingsDialog(),
    },
    {
        label: i18n.t('LABEL_LOCALE_CURRENT', {
            locale: localeToLabel(getCurrentLocale()),
        }),
        icon: 'i-material-symbols-light-translate-rounded',
        onSelect: () => {
            isOpenLocaleMenu.value = true;
        },
    },
    {
        label: i18n.t('ACTION_SIGN_OUT'),
        icon: 'i-material-symbols-light-logout-rounded',
        onSelect: () => onSignOut(),
    },
]);

const dropdownItems = computed(() => items.value);
</script>
