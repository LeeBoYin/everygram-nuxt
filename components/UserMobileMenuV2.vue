<template>
    <div
        v-if="!isAuthReady"
        class="size-11 inline-flex items-center justify-center"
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
    <button
        v-else-if="userInfo"
        type="button"
        @click="isOpenUserMenu = !isOpenUserMenu"
        aria-haspopup="true"
        aria-label="Menu"
        class="appearance-none border-0 bg-transparent cursor-pointer p-0 size-11 flex items-center justify-center rounded-full"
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
        <MobileMenuContent
            @close="isOpenUserMenu = false"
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
defineProps<{
    colorReverse?: boolean;
}>();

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
const isOpenInstallSheet = ref(false);

const onOpenInstallSheet = () => {
    isOpenUserMenu.value = false;
    isOpenInstallSheet.value = true;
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
</script>
