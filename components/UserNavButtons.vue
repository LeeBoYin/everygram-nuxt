<template>
    <div class="user-nav-buttons flex gap-1.5">
        <NuxtLink to="/trips">
            <UButton
                color="neutral"
                variant="ghost"
                icon="i-material-symbols-light-landscape-outline-rounded"
                :class="[
                    'rounded-lg text-sm lg:text-base',
                    {
                        'bg-eg-brown-200/70 text-eg-brown-800 hover:bg-eg-brown-200/90':
                            $route.name === 'trips' ||
                            $route.name === 'trip-id',
                    },
                ]"
                :label="$t('PAGE_TRIPS')"
            />
        </NuxtLink>
        <NuxtLink to="/gears">
            <UButton
                color="neutral"
                variant="ghost"
                icon="i-material-symbols-light-category-outline-rounded"
                :class="[
                    'rounded-lg text-sm lg:text-base',
                    {
                        'bg-eg-brown-200/70 text-eg-brown-800 hover:bg-eg-brown-200/90':
                            $route.name === 'gears',
                    },
                ]"
                :label="$t('PAGE_GEARS')"
            />
        </NuxtLink>
    </div>
</template>
