<template>
    <header
        :class="[
            'app-header top-0 w-full',
            {
                'bg-surface-card border-b border-surface-border':
                    !colorReverse && !seamlessMobile,
                'bg-surface-ground lg:bg-surface-card lg:border-b lg:border-surface-border':
                    !colorReverse && seamlessMobile,
            },
        ]"
    >
        <div class="app-header__inner">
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
    z-index: 1100; // higher than dropdown menu, lower than modal

    &__inner {
        height: 100%;
        max-width: var(--max-page-width);
        margin: 0 auto;
        display: grid;
        align-items: center;
        padding: 0 var(--page-container-padding);
        grid-template-columns: auto 1fr auto;
        gap: 16px;
    }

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
        justify-content: flex-end;
    }
    &__navigation {
        display: flex;
        justify-content: center;
        min-width: 0;
    }
    &__mobile-actions {
        display: flex;
        justify-content: flex-end;
    }

    @media (min-width: $lg) {
        &__inner {
            grid-template-columns: 300px 1fr 300px;
        }
        &__mobile-actions {
            display: none;
        }
        &__actions {
            display: flex;
        }
    }
}
</style>
