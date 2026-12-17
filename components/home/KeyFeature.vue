<template>
    <div :class="['key-feature', { 'key-feature--reverse': reverse }]">
        <div class="grid grid-cols-12">
            <!-- text -->
            <div
                :class="[
                    'col-span-12 lg:col-span-4',
                    reverse ? 'lg:order-2 lg:col-start-8' : 'lg:col-start-2',
                ]"
            >
                <div
                    class="h-full flex flex-col justify-center items-start p-4 lg:p-0"
                >
                    <UBadge
                        class="bg-eg-brown-200 text-eg-brown-600 flex items-center gap-2 p-2 mb-4"
                    >
                        <img
                            src="/image/key-feature-stars.svg"
                            alt="Key Feature"
                        />
                        <span class="text-sm font-bold">KEY FEATURE</span>
                    </UBadge>
                    <h2 class="text-3xl lg:text-5xl mb-6">
                        <slot name="title" />
                    </h2>
                    <p class="text-color-light text-lg leading-normal w-full">
                        <slot name="description" />
                    </p>
                </div>
            </div>
            <!-- image -->
            <div
                :class="[
                    'col-span-12 lg:col-span-6',
                    reverse ? 'lg:order-1' : 'lg:col-start-7',
                ]"
            >
                <div class="key-feature__img p-4 lg:p-0">
                    <picture>
                        <source
                            :media="`(min-width: ${constants.BREAK_POINTS.lg}px)`"
                            :srcset="props.imageSrc"
                        />
                        <img
                            :src="props.imageSrcMobile"
                            class="rounded-xl"
                            alt="Key Feature Image"
                            loading="lazy"
                        />
                    </picture>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
const props = defineProps<{
    reverse?: boolean;
    imageSrc: string;
    imageSrcMobile: string;
}>();
</script>

<style lang="scss" scoped>
@import '~/assets/theme/themes/mytheme/_variables.scss';
@import '~/assets/theme/_breakpoints.scss';
@import '~/assets/theme/_eg-colors.scss';

.key-feature {
    max-width: var(--max-page-width);
    margin: auto;
    &__img {
        img {
            width: 100%;
            height: 100%;
            object-fit: contain;
        }
        @media (min-width: $lg) {
            height: 620px;
            img {
                object-fit: cover;
                object-position: left;
            }
        }
    }
}

.key-feature {
    &--reverse &__img {
        @media (min-width: $lg) {
            img {
                object-position: right;
            }
        }
    }
}
</style>
