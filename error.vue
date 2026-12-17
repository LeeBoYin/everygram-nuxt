<template>
    <PublicPage>
        <div class="grid grid-cols-12 gap-4">
            <div class="col-span-12 lg:col-start-3 lg:col-span-8">
                <div
                    class="error-container flex flex-col py-20 items-center justify-center"
                >
                    <h1 class="error-container__title text-8xl mb-8">
                        {{ error?.statusCode }}
                    </h1>
                    <UButton
                        :label="$t('ACTION_BACK_TO_HOME')"
                        color="secondary"
                        class="rounded-full"
                        @click="clearError({ redirect: '/' })"
                    >
                        <template #leading>
                            <i class="pi pi-arrow-left" />
                        </template>
                    </UButton>
                </div>
            </div>
        </div>
    </PublicPage>
</template>

<script setup lang="ts">
import type { NuxtError } from '#app';
import PublicPage from '~/layouts/public-page.vue';
const props = defineProps({
    error: Object as () => NuxtError,
});

const statusTitle = computed(() =>
    props.error?.statusCode ? String(props.error.statusCode) : '',
);

useSeoMeta({
    title: statusTitle,
    ogTitle: statusTitle,
    ogImage: constants.SITE_DOMAIN + '/image/home-og-image.jpg',
    robots: 'noindex, nofollow',
});
</script>

<style scoped lang="scss">
@import '~/assets/theme/themes/mytheme/_variables.scss';
@import '~/assets/theme/_breakpoints.scss';

.error-container {
    aspect-ratio: 1;
    background-size: cover;
    background-repeat: no-repeat;
    background-image: url(/image/error-bg-1x.jpg);
    @media (min-width: $lg) {
        background-image: url(/image/error-bg-2x.jpg);
    }

    &__title {
        letter-spacing: 1.25rem;
    }
}
</style>
