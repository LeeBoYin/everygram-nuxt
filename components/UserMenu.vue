<template>
    <UDropdownMenu :items="dropdownItems">
        <UButton
            type="button"
            aria-haspopup="true"
            aria-controls="user-menu"
            class="text-color"
            variant="ghost"
        >
            <div class="user-menu flex gap-2 items-center w-full">
                <UserLabel v-if="user" :user="user" avatarSize="sm" />
                <span class="pi pi-angle-down flex-0"></span>
            </div>
        </UButton>
        <template #item-leading="{ item }">
            <i
                v-if="item.piIcon"
                :class="item.piIcon"
                class="shrink-0 size-4 flex items-center justify-center"
            />
        </template>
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
                  piIcon: 'pi pi-shield',
                  onSelect: () => navigateTo('/admin'),
              },
          ]
        : []),
    {
        label: i18n.t('ACTION_USER_SETTINGS'),
        piIcon: 'pi pi-user-edit',
        onSelect: () => openUserSettingsDialog(),
    },
    {
        label: i18n.t('LABEL_LOCALE_CURRENT', {
            locale: localeToLabel(getCurrentLocale()),
        }),
        piIcon: 'pi pi-language',
        onSelect: () => {
            isOpenLocaleMenu.value = true;
        },
    },
    {
        label: i18n.t('ACTION_SIGN_OUT'),
        piIcon: 'pi pi-sign-out',
        onSelect: () => onSignOut(),
    },
]);

const dropdownItems = computed(() => items.value);
</script>
