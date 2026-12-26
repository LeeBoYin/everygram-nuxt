<template>
    <div
        v-if="!isAuthReady"
        class="-mr-2.5 size-10 inline-flex items-center justify-center"
        aria-busy="true"
    >
        <UIcon
            name="i-material-symbols-light-progress-activity"
            :class="[
                'size-5 animate-spin',
                colorReverse ? 'text-white/75' : 'text-color-lighter',
            ]"
        />
    </div>
    <UPopover
        v-else
        v-model:open="isOpen"
        :content="{ align: 'end', sideOffset: 6 }"
        :ui="{ content: 'p-1.5 min-w-60' }"
    >
        <UButton
            v-if="userInfo"
            type="button"
            color="neutral"
            variant="ghost"
            aria-haspopup="true"
            aria-controls="user-menu"
            :class="[
                '-mr-4',
                colorReverse
                    ? 'text-white hover:bg-white/15 active:bg-white/20'
                    : 'text-color',
            ]"
        >
            <div class="user-menu flex gap-2 items-center w-full">
                <UserLabel :user="userInfo" avatarSize="sm" />
                <UIcon
                    name="i-material-symbols-light-keyboard-arrow-down-rounded"
                    :class="[
                        'size-6 shrink-0',
                        colorReverse ? 'text-white/80' : 'text-color-lighter',
                    ]"
                />
            </div>
        </UButton>
        <UButton
            v-else
            type="button"
            variant="ghost"
            color="neutral"
            size="lg"
            square
            icon="i-material-symbols-light-menu-rounded"
            :class="[
                '-mr-2.5',
                colorReverse
                    ? 'text-white hover:bg-white/15 active:bg-white/20'
                    : 'text-color',
            ]"
            aria-haspopup="true"
            aria-label="Menu"
        />

        <template #content>
            <div role="menu" class="flex flex-col gap-0.5 text-base">
                <!-- Logged-in top items -->
                <template v-if="userInfo">
                    <button
                        v-if="isAdmin"
                        type="button"
                        class="flex items-center gap-2.5 w-full px-2.5 py-2 rounded-md text-left text-color hover:bg-surface-hover transition-colors cursor-pointer"
                        @click="onOpenAdmin"
                    >
                        <UIcon
                            name="i-material-symbols-light-admin-panel-settings-outline-rounded"
                            class="size-6 text-color-lighter shrink-0"
                        />
                        <span>管理後台</span>
                    </button>
                    <button
                        type="button"
                        class="flex items-center gap-2.5 w-full px-2.5 py-2 rounded-md text-left text-color hover:bg-surface-hover transition-colors cursor-pointer"
                        @click="onOpenSettings"
                    >
                        <UIcon
                            name="i-material-symbols-light-manage-accounts-outline-rounded"
                            class="size-6 text-color-lighter shrink-0"
                        />
                        <span>{{ $t('ACTION_USER_SETTINGS') }}</span>
                    </button>
                    <NuxtLink
                        to="/gear-categories"
                        class="flex items-center gap-2.5 w-full px-2.5 py-2 rounded-md text-left text-color hover:bg-surface-hover transition-colors cursor-pointer"
                        @click="isOpen = false"
                    >
                        <UIcon
                            name="i-material-symbols-light-folder-managed-outline-rounded"
                            class="size-6 text-color-lighter shrink-0"
                        />
                        <span>{{ $t('PAGE_GEAR_CATEGORIES') }}</span>
                    </NuxtLink>
                    <button
                        type="button"
                        class="flex items-center gap-2.5 w-full px-2.5 py-2 rounded-md text-left text-color hover:bg-surface-hover transition-colors cursor-pointer"
                        @click="onOpenExport"
                    >
                        <UIcon
                            name="i-material-symbols-light-file-export-outline-rounded"
                            class="size-6 text-color-lighter shrink-0"
                        />
                        <span>{{ $t('ACTION_EXPORT_GEARS') }}</span>
                    </button>
                </template>
                <!-- Guest sign-in -->
                <button
                    v-else
                    type="button"
                    :disabled="!isAuthReady || isSigningIn"
                    class="flex items-center gap-2.5 w-full px-2.5 py-2 rounded-md text-left text-color hover:bg-surface-hover transition-colors cursor-pointer disabled:opacity-55"
                    @click="onSignIn"
                >
                    <UIcon
                        name="i-material-symbols-light-login-rounded"
                        class="size-6 text-color-lighter shrink-0"
                    />
                    <span>{{ $t('ACTION_SIGN_IN') }}</span>
                </button>

                <div
                    role="separator"
                    class="-mx-1.5 my-1 h-px shrink-0 bg-surface-border"
                />

                <!-- Language inline expandable submenu -->
                <button
                    type="button"
                    role="menuitem"
                    class="flex items-center justify-between gap-2 w-full px-2.5 py-2 rounded-md text-left text-color hover:bg-surface-hover transition-colors cursor-pointer"
                    :aria-expanded="expandedSection === 'locale'"
                    @click="toggleSection('locale')"
                >
                    <span class="flex items-center gap-2.5 min-w-0">
                        <UIcon
                            name="i-material-symbols-light-translate-rounded"
                            class="size-6 text-color-lighter shrink-0"
                        />
                        <span class="truncate">
                            {{
                                $t('LABEL_LOCALE_CURRENT', {
                                    locale: localeToLabel(getCurrentLocale()),
                                })
                            }}
                        </span>
                    </span>
                    <UIcon
                        name="i-material-symbols-light-keyboard-arrow-down-rounded"
                        :class="[
                            'size-4 text-color-lighter shrink-0 transition-transform duration-150',
                            { 'rotate-180': expandedSection === 'locale' },
                        ]"
                    />
                </button>
                <div
                    v-if="expandedSection === 'locale'"
                    class="flex flex-col gap-0.5 pl-7 pr-1 pb-1"
                >
                    <button
                        v-for="locale in constants.LOCALES"
                        :key="locale"
                        type="button"
                        :class="[
                            'flex items-center justify-between gap-2 w-full px-2.5 py-1.5 rounded-md text-left transition-colors cursor-pointer',
                            getCurrentLocale() === locale
                                ? 'bg-surface-subtle text-color font-medium'
                                : 'text-color-light hover:text-color hover:bg-surface-hover',
                        ]"
                        @click="setLocale(locale)"
                    >
                        <span>{{ localeToLabel(locale) }}</span>
                        <UIcon
                            v-if="getCurrentLocale() === locale"
                            name="i-material-symbols-light-check-rounded"
                            class="size-4 text-primary shrink-0"
                        />
                    </button>
                </div>

                <!-- Theme inline expandable submenu -->
                <button
                    type="button"
                    role="menuitem"
                    class="flex items-center justify-between gap-2 w-full px-2.5 py-2 rounded-md text-left text-color hover:bg-surface-hover transition-colors cursor-pointer"
                    :aria-expanded="expandedSection === 'theme'"
                    @click="toggleSection('theme')"
                >
                    <span class="flex items-center gap-2.5 min-w-0">
                        <UIcon
                            :name="currentThemeIcon"
                            class="size-6 text-color-lighter shrink-0"
                        />
                        <span class="truncate">
                            {{
                                $t('LABEL_THEME_CURRENT', {
                                    theme: currentThemeLabel,
                                })
                            }}
                        </span>
                    </span>
                    <UIcon
                        name="i-material-symbols-light-keyboard-arrow-down-rounded"
                        :class="[
                            'size-4 text-color-lighter shrink-0 transition-transform duration-150',
                            { 'rotate-180': expandedSection === 'theme' },
                        ]"
                    />
                </button>
                <div
                    v-if="expandedSection === 'theme'"
                    class="flex flex-col gap-0.5 pl-7 pr-1 pb-1"
                >
                    <button
                        v-for="option in themeOptions"
                        :key="option.value"
                        type="button"
                        :class="[
                            'flex items-center justify-between gap-2 w-full px-2.5 py-1.5 rounded-md text-left transition-colors cursor-pointer',
                            currentThemePreference === option.value
                                ? 'bg-surface-subtle text-color font-medium'
                                : 'text-color-light hover:text-color hover:bg-surface-hover',
                        ]"
                        @click="setTheme(option.value)"
                    >
                        <span class="flex items-center gap-2">
                            <UIcon
                                :name="option.icon"
                                class="size-4 text-color-lighter shrink-0"
                            />
                            <span>{{ option.label }}</span>
                        </span>
                        <UIcon
                            v-if="currentThemePreference === option.value"
                            name="i-material-symbols-light-check-rounded"
                            class="size-4 text-primary shrink-0"
                        />
                    </button>
                </div>

                <!-- Sign out -->
                <div
                    v-if="userInfo"
                    role="separator"
                    class="-mx-1.5 my-1 h-px shrink-0 bg-surface-border"
                />
                <button
                    v-if="userInfo"
                    type="button"
                    class="flex items-center gap-2.5 w-full px-2.5 py-2 rounded-md text-left text-color hover:bg-surface-hover transition-colors cursor-pointer"
                    @click="onSignOut"
                >
                    <UIcon
                        name="i-material-symbols-light-logout-rounded"
                        class="size-6 text-color-lighter shrink-0"
                    />
                    <span>{{ $t('ACTION_SIGN_OUT') }}</span>
                </button>
            </div>
        </template>
    </UPopover>
</template>

<script setup lang="ts">
import type { ThemePreference } from '~/composables/use-theme-menu-items';

defineProps<{
    colorReverse?: boolean;
}>();

const { localeToLabel, getCurrentLocale, setLocale } = useLangUtils();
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
const {
    currentThemePreference,
    currentThemeLabel,
    currentThemeIcon,
    setTheme,
} = useThemeMenuItems();
const { openUserSettingsDialog } = useUserSettingsDialog();
const { isAdmin } = useAdminRole();
const { openExportGearsDialog, preloadExportGearsDialog } =
    useExportGearsDialog();

const isOpen = ref(false);
const expandedSection = ref<'locale' | 'theme' | null>(null);

watch(isOpen, (open) => {
    if (open) {
        preloadExportGearsDialog();
    } else {
        expandedSection.value = null;
    }
});

const toggleSection = (section: 'locale' | 'theme') => {
    expandedSection.value = expandedSection.value === section ? null : section;
};

const themeOptions = computed<
    Array<{ value: ThemePreference; label: string; icon: string }>
>(() => [
    {
        value: 'system',
        label: i18n.t('LABEL_THEME_SYSTEM'),
        icon: 'i-material-symbols-light-desktop-windows-outline-rounded',
    },
    {
        value: 'light',
        label: i18n.t('LABEL_THEME_LIGHT'),
        icon: 'i-material-symbols-light-light-mode-outline-rounded',
    },
    {
        value: 'dark',
        label: i18n.t('LABEL_THEME_DARK'),
        icon: 'i-material-symbols-light-dark-mode-outline-rounded',
    },
]);

const onOpenAdmin = () => {
    isOpen.value = false;
    navigateTo('/admin');
};

const onOpenSettings = () => {
    isOpen.value = false;
    openUserSettingsDialog();
};

const onOpenExport = () => {
    isOpen.value = false;
    openExportGearsDialog();
};

const onSignIn = async () => {
    isOpen.value = false;
    await onSignInWithGoogle();
};

const { signOut } = useSignOut();
const onSignOut = async () => {
    isOpen.value = false;
    await signOut();
};
</script>
