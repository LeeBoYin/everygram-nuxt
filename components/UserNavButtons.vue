<template>
    <div class="user-nav-buttons flex gap-2">
        <NuxtLink to="/trips">
            <UButton
                :class="[
                    'user-nav-buttons__button rounded-md',
                    'py-1 px-2 lg:py-2 lg:px-4',
                    'text-sm lg:text-base',
                    {
                        'user-nav-buttons__button--active':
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
        <NuxtLink to="/gears">
            <UButton
                :class="[
                    'user-nav-buttons__button rounded-md',
                    'py-1 px-2 lg:py-2 lg:px-4',
                    'text-sm lg:text-base',
                    {
                        'user-nav-buttons__button--active':
                            $route.name === 'gears',
                    },
                ]"
                :label="$t('PAGE_GEARS')"
                variant="ghost"
            >
                <template #leading>
                    <span class="material-symbols-outlined mr-1">category</span>
                </template>
            </UButton>
        </NuxtLink>
    </div>
</template>

<style lang="scss">
@import '~/assets/theme/themes/mytheme/_variables.scss';
.user-nav-buttons {
    &__button--active {
        background-color: $eg-c-primary-lighter;
    }
}
</style>
