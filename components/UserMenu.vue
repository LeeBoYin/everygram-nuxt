<template>
    <UDropdownMenu
        v-if="userInfo"
        :items="dropdownItems"
        :content="{ align: 'end' }"
    >
        <UButton
            type="button"
            color="neutral"
            variant="ghost"
            aria-haspopup="true"
            aria-controls="user-menu"
            :class="
                colorReverse
                    ? 'text-white hover:bg-white/15 active:bg-white/20'
                    : 'text-color'
            "
        >
            <div class="user-menu flex gap-2 items-center w-full">
                <UserLabel :user="userInfo" avatarSize="sm" />
                <UIcon
                    name="i-material-symbols-light-keyboard-arrow-down-rounded"
                    :class="[
                        'size-5 shrink-0',
                        colorReverse ? 'text-white/80' : 'text-color-lighter',
                    ]"
                />
            </div>
        </UButton>
    </UDropdownMenu>
    <UDropdownMenu
        v-else
        :items="guestDropdownItems"
        :content="{ align: 'end' }"
    >
        <UButton
            type="button"
            variant="ghost"
            color="neutral"
            size="lg"
            square
            icon="i-material-symbols-light-menu-rounded"
            :class="
                colorReverse
                    ? 'text-white hover:bg-white/15 active:bg-white/20'
                    : 'text-color'
            "
            aria-haspopup="true"
            aria-label="Menu"
        />
    </UDropdownMenu>
    <LocaleMenuDialog
        :isOpen="isOpenLocaleMenu"
        @close="isOpenLocaleMenu = false"
    />
    <ThemeMenuDialog
        :isOpen="isOpenThemeMenu"
        @close="isOpenThemeMenu = false"
    />
</template>

<script setup lang="ts">
defineProps<{
    colorReverse?: boolean;
}>();

const { localeToLabel, getCurrentLocale } = useLangUtils();
const i18n = useI18n();
const userStore = useUserStore();
const { user, isAuthReady } = storeToRefs(userStore);
const userInfo = computed<UserInfo | null>(() =>
    user.value
        ? {
              displayName: user.value.displayName || '',
              photoURL: user.value.photoURL || '',
          }
        : null,
);
const { onSignInWithGoogle, isSigningIn } = useSignIn();

const onSignOut = async () => {
    await userStore.signOutUser();
    navigateTo('/');
};

const isOpenLocaleMenu = ref(false);
const isOpenThemeMenu = ref(false);
const { currentThemeLabel, currentThemeIcon } = useThemeMenuItems();
const { openUserSettingsDialog } = useUserSettingsDialog();
const { isAdmin } = useAdminRole();

const localeAndThemeItems = computed(() => [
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
        label: i18n.t('LABEL_THEME_CURRENT', {
            theme: currentThemeLabel.value,
        }),
        icon: currentThemeIcon.value,
        onSelect: () => {
            isOpenThemeMenu.value = true;
        },
    },
]);

const dropdownItems = computed(() => [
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
    ...localeAndThemeItems.value,
    {
        label: i18n.t('ACTION_SIGN_OUT'),
        icon: 'i-material-symbols-light-logout-rounded',
        onSelect: () => onSignOut(),
    },
]);

const guestDropdownItems = computed(() => [
    {
        label: i18n.t('ACTION_SIGN_IN'),
        icon: 'i-material-symbols-light-login-rounded',
        disabled: !isAuthReady.value || isSigningIn.value,
        onSelect: () => onSignInWithGoogle(),
    },
    ...localeAndThemeItems.value,
]);
</script>
