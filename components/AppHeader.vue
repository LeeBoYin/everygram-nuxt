<template>
    <header
        :class="[
            'app-header top-0 w-full',
            {
                'bg-surface-card/85 backdrop-blur-md lg:bg-surface-card lg:backdrop-blur-none border-b border-surface-border':
                    !colorReverse && !seamlessMobile,
                'bg-surface-ground/85 backdrop-blur-md lg:bg-surface-card lg:backdrop-blur-none lg:border-b lg:border-surface-border':
                    !colorReverse && seamlessMobile,
            },
        ]"
    >
        <div class="app-header__left">
            <slot name="left">
                <!-- default show logo -->
                <NuxtLink :to="user ? '/gears' : '/'" class="flex items-center">
                    <img
                        class="app-header__logo h-5 lg:h-6 w-auto"
                        :src="
                            colorReverse
                                ? '/image/logo-horizontal-white.svg'
                                : '/image/logo-horizontal.svg'
                        "
                        alt="App Logo"
                    />
                </NuxtLink>
            </slot>
        </div>
        <div class="app-header__navigation">
            <slot name="navigation" />
        </div>
        <div class="app-header__actions">
            <slot name="actions" />
        </div>
        <div class="app-header__mobile-actions">
            <slot name="mobile-actions" />
        </div>
    </header>
</template>

<script setup lang="ts">
const props = defineProps<{
    colorReverse?: boolean;
    seamlessMobile?: boolean;
}>();
const userStore = useUserStore();
const { user } = storeToRefs(userStore);
</script>

<style lang="scss">
@import '~/assets/theme/_breakpoints.scss';

.app-header {
    height: var(--app-header-height);
    display: grid;
    align-items: center;
    padding: 0 16px;
    grid-template-columns: auto 1fr auto;
    gap: 16px;
    z-index: 1100; // higher than dropdown menu, lower than modal

    &__logo {
        vertical-align: middle;
    }
    &__left {
        display: flex;
        align-items: center;
        justify-content: flex-start;
    }
    &__actions {
        display: none;
    }
    &__navigation {
        display: flex;
        justify-content: center;
        min-width: 0;
    }
    &__actions {
        justify-content: flex-end;
    }
    &__mobile-actions {
        display: flex;
        justify-content: flex-end;
    }

    @media (min-width: $lg) {
        padding: 0 40px;
        grid-template-columns: 300px 1fr 300px;
        &__mobile-actions {
            display: none;
        }
        &__actions {
            display: flex;
        }
    }
}
</style>
