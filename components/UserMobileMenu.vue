<template>
    <UButton
        type="button"
        @click="isOpen = !isOpen"
        aria-haspopup="true"
        aria-controls="user-mobile-menu"
        variant="ghost"
        size="sm"
        square
        icon="i-material-symbols-light-menu-rounded"
        class="rounded-full"
    />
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
                            icon="i-material-symbols-light-landscape-outline-rounded"
                            variant="ghost"
                        />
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
                            icon="i-material-symbols-light-category-outline-rounded"
                            variant="ghost"
                        />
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
                        icon="i-material-symbols-light-translate-rounded"
                        @click="
                            () => {
                                isOpenLocaleMenu = true;
                                isOpen = false;
                            }
                        "
                    />
                    <UButton
                        :class="['justify-start', 'user-mobile-menu__button']"
                        :label="$t('ACTION_SIGN_OUT')"
                        variant="ghost"
                        icon="i-material-symbols-light-logout-rounded"
                        @click="onSignOut"
                    />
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
@import '~/assets/theme/_eg-colors.scss';
.user-mobile-menu {
    &__button--active {
        background-color: $eg-c-primary-lighter;
    }
}
</style>
