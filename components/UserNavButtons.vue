<template>
    <div
        v-if="variant === 'mobile-dock'"
        class="flex items-center gap-1"
    >
        <NuxtLink
            v-for="tab in mobileTabs"
            :key="tab.to"
            :to="tab.to"
            replace
            :aria-label="tab.label"
            :aria-current="tab.active ? 'page' : undefined"
            :class="[
                'flex items-center justify-center w-16 h-11 rounded-full transition-colors',
                tab.active
                    ? 'bg-eg-brown-200/85 text-primary ring-1 ring-inset ring-primary/15 dark:bg-[#c4b299]/18 dark:text-primary dark:ring-[#c4b299]/20'
                    : 'text-color-light hover:text-color hover:bg-eg-brown-200/50 dark:hover:bg-surface-hover',
            ]"
            @click="onMobileTabClick($event, tab)"
        >
            <UIcon :name="tab.icon" class="size-[26px] shrink-0" />
        </NuxtLink>
    </div>
    <div v-else class="user-nav-buttons flex gap-1.5">
        <NuxtLink v-for="tab in tabs" :key="tab.to" :to="tab.to">
            <UButton
                color="neutral"
                variant="ghost"
                :icon="tab.icon"
                :class="[
                    'rounded-lg h-9 lg:h-10 px-2.5 lg:px-3.5 text-sm lg:text-base',
                    {
                        'bg-eg-brown-200/70 text-eg-brown-800 hover:bg-eg-brown-200/90 dark:bg-[#c4b299]/18 dark:text-[#c4b299] dark:hover:bg-[#c4b299]/26':
                            tab.active,
                    },
                ]"
                :label="tab.label"
            />
        </NuxtLink>
    </div>
</template>

<script setup lang="ts">
withDefaults(
    defineProps<{
        variant?: 'header' | 'mobile-dock';
    }>(),
    {
        variant: 'header',
    },
);

const route = useRoute();
const { t } = useI18n();
const { saveCurrentTabScroll } = useTabScrollMemory();

const onMobileTabClick = (
    event: MouseEvent,
    tab: { to: string; active: boolean },
) => {
    if (tab.active) {
        event.preventDefault();
        const prefersReduced =
            import.meta.client &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({
            top: 0,
            behavior: prefersReduced ? 'auto' : 'smooth',
        });
        return;
    }
    saveCurrentTabScroll(route.path);
};

const tabs = computed(() => [
    {
        to: '/gears',
        icon: 'i-material-symbols-light-category-outline-rounded',
        label: t('PAGE_GEARS'),
        active: route.name === 'gears',
    },
    {
        to: '/trips',
        icon: 'i-material-symbols-light-landscape-outline-rounded',
        label: t('PAGE_TRIPS'),
        active: route.name === 'trips' || route.name === 'trip-id',
    },
]);

const mobileTabs = computed(() => [
    ...tabs.value,
    {
        to: '/menu',
        icon: 'i-material-symbols-light-menu-rounded',
        label: t('PAGE_MENU'),
        active: route.name === 'menu',
    },
]);
</script>
