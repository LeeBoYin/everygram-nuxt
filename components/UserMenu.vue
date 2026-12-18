<template>
    <UDropdownMenu
        v-if="user"
        :items="dropdownItems"
        :content="{ align: 'end' }"
    >
        <UButton
            type="button"
            color="neutral"
            variant="ghost"
            aria-haspopup="true"
            aria-controls="user-menu"
            class="text-color"
        >
            <div class="user-menu flex gap-2 items-center w-full">
                <UserLabel :user="user" avatarSize="sm" />
                <UIcon
                    name="i-material-symbols-light-keyboard-arrow-down-rounded"
                    class="size-5 text-color-lighter shrink-0"
                />
            </div>
        </UButton>
    </UDropdownMenu>
    <UButton
        v-else-if="isAuthReady"
        type="button"
        color="neutral"
        variant="outline"
        icon="i-material-symbols-light-login-rounded"
        :label="$t('ACTION_SIGN_IN')"
        :loading="isSigningIn"
        @click="onSignInWithGoogle"
    />
    <LocaleMenuDialog
        :isOpen="isOpenLocaleMenu"
        @close="isOpenLocaleMenu = false"
    />
</template>

<script setup>
const { localeToLabel, getCurrentLocale } = useLangUtils();
const i18n = useI18n();
const userStore = useUserStore();
const { user, isAuthReady } = storeToRefs(userStore);
const { onSignInWithGoogle, isSigningIn } = useSignIn();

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
