<template>
    <div
        v-if="variant === 'mobile-dock'"
        class="flex items-center gap-1"
    >
        <NuxtLink
            v-for="tab in tabs"
            :key="tab.to"
            :to="tab.to"
            :class="[
                'flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap',
                tab.active
                    ? 'bg-eg-brown-200/75 text-eg-brown-800 dark:bg-[#c4b299]/18 dark:text-[#c4b299]'
                    : 'text-color-light hover:text-color hover:bg-eg-brown-200/40 dark:hover:bg-surface-hover',
            ]"
        >
            <UIcon :name="tab.icon" class="size-5 shrink-0" />
            <span>{{ tab.label }}</span>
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

const tabs = computed(() => [
    {
        to: '/trips',
        icon: 'i-material-symbols-light-landscape-outline-rounded',
        label: t('PAGE_TRIPS'),
        active: route.name === 'trips' || route.name === 'trip-id',
    },
    {
        to: '/gears',
        icon: 'i-material-symbols-light-category-outline-rounded',
        label: t('PAGE_GEARS'),
        active: route.name === 'gears',
    },
]);
</script>
