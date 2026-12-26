<template>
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
                name="i-material-symbols-light-edit-outline-rounded"
                class="size-6 text-color-lighter shrink-0"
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
                        class="size-6"
                    />
                </div>
                <span class="font-semibold text-base text-color truncate">
                    {{ $t('ACTION_SIGN_IN') }}
                </span>
            </div>
            <UIcon
                name="i-material-symbols-light-chevron-right-rounded"
                class="size-6 text-color-lighter shrink-0"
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
                class="size-6 text-color-lighter shrink-0"
            />
            <span>管理後台</span>
        </button>

        <NuxtLink
            v-if="user"
            to="/gear-categories"
            class="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-left text-base text-color hover:bg-eg-brown-200/55 active:bg-eg-brown-200/80 dark:hover:bg-surface-hover dark:active:bg-surface-subtle transition-colors cursor-pointer"
            @click="emit('close')"
        >
            <UIcon
                name="i-material-symbols-light-folder-managed-outline-rounded"
                class="size-6 text-color-lighter shrink-0"
            />
            <span>{{ $t('PAGE_GEAR_CATEGORIES') }}</span>
        </NuxtLink>

        <button
            v-if="user"
            type="button"
            class="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-left text-base text-color hover:bg-eg-brown-200/55 active:bg-eg-brown-200/80 dark:hover:bg-surface-hover dark:active:bg-surface-subtle transition-colors cursor-pointer"
            @click="onOpenExport"
        >
            <UIcon
                name="i-material-symbols-light-file-export-outline-rounded"
                class="size-6 text-color-lighter shrink-0"
            />
            <span>{{ $t('ACTION_EXPORT_GEARS') }}</span>
        </button>

        <!-- Language switcher -->
        <button
            type="button"
            class="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-left text-base text-color hover:bg-eg-brown-200/55 active:bg-eg-brown-200/80 dark:hover:bg-surface-hover dark:active:bg-surface-subtle transition-colors cursor-pointer"
            @click="emit('open-locale')"
        >
            <UIcon
                name="i-material-symbols-light-translate-rounded"
                class="size-6 text-color-lighter shrink-0"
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
            @click="emit('open-theme')"
        >
            <UIcon
                :name="currentThemeIcon"
                class="size-6 text-color-lighter shrink-0"
            />
            <span>
                {{
                    $t('LABEL_THEME_CURRENT', {
                        theme: currentThemeLabel,
                    })
                }}
            </span>
        </button>

        <!-- Install PWA (hidden when already installed as standalone) -->
        <button
            v-if="canInstall"
            type="button"
            class="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-left text-base text-color hover:bg-eg-brown-200/55 active:bg-eg-brown-200/80 dark:hover:bg-surface-hover dark:active:bg-surface-subtle transition-colors cursor-pointer"
            @click="onInstallPwa"
        >
            <UIcon
                name="i-material-symbols-light-install-mobile-rounded"
                class="size-6 text-color-lighter shrink-0"
            />
            <span>{{ $t('PWA_INSTALL_ACTION') }}</span>
        </button>

        <!-- Sign out (logged-in only) -->
        <button
            v-if="user"
            type="button"
            class="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-left text-base text-color hover:bg-eg-brown-200/55 active:bg-eg-brown-200/80 dark:hover:bg-surface-hover dark:active:bg-surface-subtle transition-colors cursor-pointer"
            @click="onSignOut"
        >
            <UIcon
                name="i-material-symbols-light-logout-rounded"
                class="size-6 text-color-lighter shrink-0"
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
            @click="emit('close')"
        >
            {{ $t('PAGE_RELEASE_NOTES') }}
        </NuxtLink>
        <NuxtLink
            to="/privacy"
            class="flex items-center w-full px-3 py-2.5 rounded-lg text-left text-base text-color hover:bg-eg-brown-200/55 active:bg-eg-brown-200/80 dark:hover:bg-surface-hover dark:active:bg-surface-subtle transition-colors"
            @click="emit('close')"
        >
            {{ $t('PAGE_PRIVACY_POLICY') }}
        </NuxtLink>
        <NuxtLink
            to="/terms"
            class="flex items-center w-full px-3 py-2.5 rounded-lg text-left text-base text-color hover:bg-eg-brown-200/55 active:bg-eg-brown-200/80 dark:hover:bg-surface-hover dark:active:bg-surface-subtle transition-colors"
            @click="emit('close')"
        >
            {{ $t('PAGE_TERMS_OF_SERVICE') }}
        </NuxtLink>
        <NuxtLink
            to="https://docs.google.com/forms/d/e/1FAIpQLSdYyYfy1i7yfBjf-KrqlpD97UVxxtMrAqEyBlRoqWb3INEgeg/viewform"
            target="_blank"
            rel="noopener"
            class="flex items-center gap-1.5 w-full px-3 py-2.5 rounded-lg text-left text-base text-color hover:bg-eg-brown-200/55 active:bg-eg-brown-200/80 dark:hover:bg-surface-hover dark:active:bg-surface-subtle transition-colors"
            @click="onClickFeedback"
        >
            <span>{{ $t('ACTION_FEEDBACK') }}</span>
            <UIcon
                name="i-material-symbols-light-open-in-new-rounded"
                class="size-4 text-color-lighter shrink-0"
            />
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
</template>

<script setup lang="ts">
const emit = defineEmits<{
    close: [];
    'open-locale': [];
    'open-theme': [];
    'open-install': [];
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
const { currentThemeLabel, currentThemeIcon } = useThemeMenuItems();
const { openUserSettingsDialog } = useUserSettingsDialog();
const { isAdmin } = useAdminRole();
const { openExportGearsDialog, preloadExportGearsDialog } =
    useExportGearsDialog();
onMounted(preloadExportGearsDialog);
const { onSignInWithGoogle, isSigningIn } = useSignIn();
const { canInstall, hasNativePrompt, triggerNativeInstall } = usePwaInstall();

const onInstallPwa = async () => {
    if (hasNativePrompt.value) {
        emit('close');
        await triggerNativeInstall();
        return;
    }
    emit('open-install');
};

const onSignIn = async () => {
    emit('close');
    await onSignInWithGoogle();
};

const onOpenSettings = () => {
    emit('close');
    openUserSettingsDialog();
};

const onOpenExport = () => {
    emit('close');
    openExportGearsDialog();
};

const onOpenAdmin = () => {
    emit('close');
    navigateTo('/admin');
};

const { signOut } = useSignOut();
const onSignOut = async () => {
    emit('close');
    await signOut();
};

const onClickFeedback = () => {
    emit('close');
    analyticsUtils.log(constants.ANALYTICS_EVENTS.CLICK_FEEDBACK_BUTTON);
};
</script>
