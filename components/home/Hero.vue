<template>
    <div class="hero w-full relative flex flex-col lg:block">
        <div
            class="hero__img h-[300px] w-full shrink-0 lg:h-auto lg:w-auto lg:absolute lg:top-0 lg:right-0 lg:left-1/2 lg:bottom-0"
        ></div>
        <div
            class="pointer-events-none absolute inset-0 hidden dark:block bg-[#141210]/48"
        ></div>
        <div class="container py-8 lg:py-0 lg:h-full relative z-10">
            <div
                class="grid grid-cols-12 gap-4 lg:h-full lg:items-stretch"
            >
                <div
                    class="col-span-10 col-start-2 lg:col-span-4 lg:h-full lg:pt-16"
                >
                    <div
                        class="h-full flex flex-col justify-center gap-6 lg:gap-10"
                    >
                        <h1
                            class="hero__slogan text-4xl lg:text-5xl xl:text-6xl font-semibold tracking-tight leading-tight text-white"
                        >
                            {{ $t('APP_SLOGAN') }}
                        </h1>
                        <div class="flex flex-col items-start gap-4">
                            <HomeCtaButton
                                severity="contrast"
                                size="xl"
                                container-name="hero"
                            />
                            <UButton
                                color="neutral"
                                variant="outline"
                                size="lg"
                                icon="i-material-symbols-light-arrow-downward-rounded"
                                class="bg-[#332720]/25 text-white ring-white/60 hover:bg-[#332720]/38 hover:ring-white"
                                :label="$t('ACTION_SEE_KEY_FEATURES')"
                                @click="() => emit('see-key-features')"
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
const emit = defineEmits<{
    'see-key-features': [];
}>();
</script>

<style lang="scss" scoped>
@import '~/assets/theme/_breakpoints.scss';

.hero {
    background-color: var(--color-eg-brown-400);
    min-height: 600px;
    @media (min-width: $lg) {
        height: 600px;
    }
    &__img {
        background-image: url(/image/home-hero-1x.jpg);
        background-position: bottom center;
        background-size: cover;
        background-repeat: no-repeat;

        @media (min-width: $lg) {
            background-image: url(/image/home-hero-2x.jpg);
            background-size: cover;
            background-position: left center;
        }
    }
    &__slogan {
        white-space: pre-line;
    }
}
</style>
