<template>
    <UButton
        type="button"
        @click="isOpen = !isOpen"
        aria-haspopup="true"
        aria-controls="user-mobile-menu"
        variant="ghost"
        size="sm"
        square
        class="rounded-full"
    >
        <i class="pi pi-bars" />
    </UButton>
    <USlideover v-model:open="isOpen" side="right">
        <template #header>
            <div class="user-menu flex gap-2 items-center">
                <img
                    class="rounded-full"
                    width="32px"
                    height="32px"
                    :src="user?.photoURL"
                    alt="User Photo"
                />
                <div class="text-ellipsis">
                    {{ user?.displayName }}
                </div>
            </div>
        </template>
        <template #body>
            <div class="user-mobile-menu flex flex-col justify-between h-full">
                <div class="flex flex-col gap-2">
                    <NuxtLink
                        to="/trips"
                        class="block w-full"
                        @click="
                            () => {
                                isOpen = false;
                            }
                        "
                    >
                        <UButton
                            :class="[
                                'justify-start w-full',
                                'user-mobile-menu__button',
                                {
                                    'user-mobile-menu__button--active':
                                        $route.name === 'trips' ||
                                        $route.name === 'trip-id',
                                },
                            ]"
                            :label="$t('PAGE_TRIPS')"
                            variant="ghost"
                        >
                            <template #leading>
                                <span class="material-symbols-outlined mr-1"
                                    >landscape</span
                                >
                            </template>
                        </UButton>
                    </NuxtLink>
                    <NuxtLink
                        to="/gears"
                        class="block w-full"
                        @click="
                            () => {
                                isOpen = false;
                            }
                        "
                    >
                        <UButton
                            :class="[
                                'justify-start w-full',
                                'user-mobile-menu__button',
                                {
                                    'user-mobile-menu__button--active':
                                        $route.name === 'gears',
                                },
                            ]"
                            :label="$t('PAGE_GEARS')"
                            variant="ghost"
                        >
                            <template #leading>
                                <span class="material-symbols-outlined mr-1"
                                    >category</span
                                >
                            </template>
                        </UButton>
                    </NuxtLink>
                </div>
                <div class="flex flex-col gap-2">
                    <UButton
                        :class="['justify-start', 'user-mobile-menu__button']"
                        :label="
                            $t('LABEL_LOCALE_CURRENT', {
                                locale: localeToLabel(getCurrentLocale()),
                            })
                        "
                        variant="ghost"
                        @click="
                            () => {
                                isOpenLocaleMenu = true;
                                isOpen = false;
                            }
                        "
                    >
                        <template #leading>
                            <i class="pi pi-language" />
                        </template>
                    </UButton>
                    <UButton
                        :class="['justify-start', 'user-mobile-menu__button']"
                        :label="$t('ACTION_SIGN_OUT')"
                        variant="ghost"
                        @click="onSignOut"
                    >
                        <template #leading>
                            <i class="pi pi-sign-out" />
                        </template>
                    </UButton>
                </div>
            </div>
        </template>
    </USlideover>
    <LocaleMenuBottomSheet
        :isOpen="isOpenLocaleMenu"
        @close="isOpenLocaleMenu = false"
    />
</template>

<script setup>
const { localeToLabel, getCurrentLocale } = useLangUtils();
const userStore = useUserStore();
const { user } = storeToRefs(userStore);
const isOpen = ref(false);
const isOpenLocaleMenu = ref(false);

const onSignOut = async () => {
    await userStore.signOutUser();
    navigateTo('/');
};
</script>

<style lang="scss">
@import '~/assets/theme/themes/mytheme/_variables.scss';
.user-mobile-menu {
    &__button--active {
        background-color: rgba($buttonBg, $textButtonActiveBgOpacity);
    }
}
</style>
