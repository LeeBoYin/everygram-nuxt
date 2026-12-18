<template>
    <button
        v-if="userInfo"
        type="button"
        @click="isOpenUserMenu = !isOpenUserMenu"
        aria-haspopup="true"
        class="appearance-none border-0 bg-transparent cursor-pointer p-0 flex items-center"
    >
        <UserAvatar :user="userInfo" avatarSize="sm" />
    </button>
    <UButton
        v-else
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
        @click="isOpenUserMenu = !isOpenUserMenu"
    />
    <BottomSheet :isOpen="isOpenUserMenu" @close="isOpenUserMenu = false">
        <div class="flex flex-col gap-0.5 pb-2">
            <!-- Top account / sign-in card -->
            <button
                v-if="userInfo"
                type="button"
                class="flex items-center justify-between gap-3 w-full p-3 mb-2 rounded-xl border border-surface-border bg-surface-card hover:border-surface-border-strong hover:bg-eg-brown-50 dark:hover:bg-surface-hover transition-colors cursor-pointer text-left"
                @click="onOpenSettings"
            >
                <UserLabel
                    :user="userInfo"
                    avatarSize="md"
                    class="font-semibold text-base"
                />
                <UIcon
                    name="i-material-symbols-light-settings-outline-rounded"
                    class="size-5 text-color-lighter shrink-0"
                />
            </button>
            <button
                v-else
                type="button"
                :disabled="!isAuthReady || isSigningIn"
                class="flex items-center justify-between gap-3 w-full p-3 mb-2 rounded-xl border border-surface-border bg-surface-card hover:border-surface-border-strong hover:bg-eg-brown-50 dark:hover:bg-surface-hover transition-colors cursor-pointer text-left disabled:opacity-55"
                @click="onSignIn"
            >
                <div class="flex items-center gap-3 min-w-0">
                    <div
                        class="size-10 rounded-full bg-eg-brown-200 dark:bg-surface-subtle flex items-center justify-center text-color-light shrink-0"
                    >
                        <UIcon
                            name="i-material-symbols-light-person-outline-rounded"
                            class="size-5"
                        />
                    </div>
                    <span class="font-semibold text-base text-color truncate">
                        {{ $t('ACTION_SIGN_IN') }}
                    </span>
                </div>
                <UIcon
                    name="i-material-symbols-light-chevron-right-rounded"
                    class="size-5 text-color-lighter shrink-0"
                />
            </button>

            <!-- Admin entry (zh-TW admin only) -->
            <button
                v-if="user && isAdmin"
                type="button"
                class="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-left text-base text-color hover:bg-eg-brown-200/55 active:bg-eg-brown-200/80 dark:hover:bg-surface-hover dark:active:bg-surface-subtle transition-colors cursor-pointer"
                @click="onOpenAdmin"
            >
                <UIcon
                    name="i-material-symbols-light-admin-panel-settings-outline-rounded"
                    class="size-5 text-color-lighter shrink-0"
                />
                <span>管理後台</span>
            </button>

            <!-- Language switcher -->
            <button
                type="button"
                class="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-left text-base text-color hover:bg-eg-brown-200/55 active:bg-eg-brown-200/80 dark:hover:bg-surface-hover dark:active:bg-surface-subtle transition-colors cursor-pointer"
                @click="onOpenLocaleMenu"
            >
                <UIcon
                    name="i-material-symbols-light-translate-rounded"
                    class="size-5 text-color-lighter shrink-0"
                />
                <span>
                    {{
                        $t('LABEL_LOCALE_CURRENT', {
                            locale: localeToLabel(getCurrentLocale()),
                        })
                    }}
                </span>
            </button>

            <!-- Theme switcher -->
            <button
                type="button"
                class="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-left text-base text-color hover:bg-eg-brown-200/55 active:bg-eg-brown-200/80 dark:hover:bg-surface-hover dark:active:bg-surface-subtle transition-colors cursor-pointer"
                @click="onOpenThemeMenu"
            >
                <UIcon
                    :name="currentThemeIcon"
                    class="size-5 text-color-lighter shrink-0"
                />
                <span>
                    {{
                        $t('LABEL_THEME_CURRENT', {
                            theme: currentThemeLabel,
                        })
                    }}
                </span>
            </button>

            <!-- Sign out (logged-in only) -->
            <button
                v-if="user"
                type="button"
                class="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-left text-base text-danger hover:bg-[#fdf4f3] active:bg-[#fae8e6] dark:hover:bg-[#e5928c]/15 dark:active:bg-[#e5928c]/22 transition-colors cursor-pointer"
                @click="onSignOut"
            >
                <UIcon
                    name="i-material-symbols-light-logout-rounded"
                    class="size-5 opacity-80 shrink-0"
                />
                <span>{{ $t('ACTION_SIGN_OUT') }}</span>
            </button>

            <!-- Divider -->
            <div class="my-2 h-px bg-surface-border" />

            <!-- Footer links & SNS (one item per row, copyright omitted on mobile) -->
            <div class="px-3 pt-1 pb-1.5 text-xs text-color-light">
                {{ $t('LABEL_MORE_INFO_AND_SUPPORT') }}
            </div>
            <NuxtLink
                to="/release-notes"
                class="flex items-center w-full px-3 py-2.5 rounded-lg text-left text-base text-color hover:bg-eg-brown-200/55 active:bg-eg-brown-200/80 dark:hover:bg-surface-hover dark:active:bg-surface-subtle transition-colors"
                @click="isOpenUserMenu = false"
            >
                {{ $t('PAGE_RELEASE_NOTES') }}
            </NuxtLink>
            <NuxtLink
                :to="`/privacy/${$i18n.locale}`"
                class="flex items-center w-full px-3 py-2.5 rounded-lg text-left text-base text-color hover:bg-eg-brown-200/55 active:bg-eg-brown-200/80 dark:hover:bg-surface-hover dark:active:bg-surface-subtle transition-colors"
                @click="isOpenUserMenu = false"
            >
                {{ $t('PAGE_PRIVACY_POLICY') }}
            </NuxtLink>
            <NuxtLink
                to="https://docs.google.com/forms/d/e/1FAIpQLSdYyYfy1i7yfBjf-KrqlpD97UVxxtMrAqEyBlRoqWb3INEgeg/viewform"
                target="_blank"
                rel="noopener"
                class="flex items-center w-full px-3 py-2.5 rounded-lg text-left text-base text-color hover:bg-eg-brown-200/55 active:bg-eg-brown-200/80 dark:hover:bg-surface-hover dark:active:bg-surface-subtle transition-colors"
                @click="onClickFeedback"
            >
                {{ $t('ACTION_FEEDBACK') }}
            </NuxtLink>
            <div class="flex items-center gap-1 px-1 pt-1">
                <NuxtLink
                    to="https://www.facebook.com/everygram"
                    target="_blank"
                    rel="noopener"
                    :aria-label="$t('PAGE_FACEBOOK_PAGE')"
                >
                    <UButton
                        variant="ghost"
                        size="md"
                        class="rounded-full text-color-lighter"
                        square
                        icon="i-lucide-facebook"
                        :aria-label="$t('PAGE_FACEBOOK_PAGE')"
                    />
                </NuxtLink>
                <NuxtLink
                    to="https://www.instagram.com/everygram.app/"
                    target="_blank"
                    rel="noopener"
                    :aria-label="$t('PAGE_INSTAGRAM')"
                >
                    <UButton
                        variant="ghost"
                        size="md"
                        class="rounded-full text-color-lighter"
                        square
                        icon="i-lucide-instagram"
                        :aria-label="$t('PAGE_INSTAGRAM')"
                    />
                </NuxtLink>
            </div>
        </div>
    </BottomSheet>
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
defineProps<{
    colorReverse?: boolean;
}>();

const { localeToLabel, getCurrentLocale } = useLangUtils();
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
const isOpenUserMenu = ref(false);
const isOpenLocaleMenu = ref(false);
const isOpenThemeMenu = ref(false);
const { currentThemeLabel, currentThemeIcon } = useThemeMenuItems();
const { openUserSettingsDialog } = useUserSettingsDialog();
const { isAdmin } = useAdminRole();
const { onSignInWithGoogle, isSigningIn } = useSignIn();

const onSignIn = async () => {
    isOpenUserMenu.value = false;
    await onSignInWithGoogle();
};

const onOpenSettings = () => {
    isOpenUserMenu.value = false;
    openUserSettingsDialog();
};

const onOpenAdmin = () => {
    isOpenUserMenu.value = false;
    navigateTo('/admin');
};

const onOpenLocaleMenu = () => {
    isOpenUserMenu.value = false;
    isOpenLocaleMenu.value = true;
};

const onBackFromLocaleMenu = () => {
    isOpenLocaleMenu.value = false;
    isOpenUserMenu.value = true;
};

const onOpenThemeMenu = () => {
    isOpenUserMenu.value = false;
    isOpenThemeMenu.value = true;
};

const onBackFromThemeMenu = () => {
    isOpenThemeMenu.value = false;
    isOpenUserMenu.value = true;
};

const onSignOut = async () => {
    isOpenUserMenu.value = false;
    await userStore.signOutUser();
    navigateTo('/');
};

const onClickFeedback = () => {
    isOpenUserMenu.value = false;
    analyticsUtils.log(constants.ANALYTICS_EVENTS.CLICK_FEEDBACK_BUTTON);
};
</script>
