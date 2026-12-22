<template>
    <div class="trip-header">
        <div class="trip-header__banner relative">
            <!-- banner image -->
            <picture class="trip-header__banner-image">
                <template v-if="trip.bannerImage">
                    <source
                        :media="`(min-width: ${constants.BREAK_POINTS.lg}px)`"
                        :srcset="desktopBannerImage"
                    />
                    <img
                        :src="mobileBannerImage"
                        alt="Trip Banner Image"
                        class="rounded-xl"
                    />
                </template>
                <template v-else>
                    <img
                        :src="constants.DEFAULT_TRIP_BANNER_IMAGE_PATH"
                        alt="Trip Banner Image"
                        class="rounded-xl dark:hidden"
                    />
                    <img
                        :src="constants.DEFAULT_TRIP_BANNER_IMAGE_DARK_PATH"
                        alt="Trip Banner Image"
                        class="rounded-xl hidden dark:block"
                    />
                </template>
            </picture>
            <!-- banner actions -->
            <div class="absolute bottom-0 right-0 p-4">
                <slot name="banner-actions" />
            </div>
        </div>
        <div class="grid grid-cols-12 gap-4 gap-y-4 lg:gap-y-8 py-6">
            <div class="col-span-12 lg:col-span-8">
                <!-- title -->
                <h1 class="text-2xl font-semibold text-color">
                    {{ trip.title }}
                </h1>
                <!-- public tag & trip date -->
                <div
                    v-if="isPublishedTrip || hasDate"
                    class="flex flex-wrap items-center gap-2 mt-2"
                >
                    <span
                        v-if="isPublishedTrip"
                        class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-sm font-normal bg-surface-card text-color-light border border-surface-border"
                    >
                        <UIcon
                            name="i-material-symbols-light-language"
                            class="size-4 shrink-0"
                        />
                        <span>{{ $t('LABEL_PUBLIC') }}</span>
                    </span>
                    <TripDate :trip="trip" />
                </div>
                <!-- trip description -->
                <TripDescription
                    v-if="trip.description"
                    :trip="trip"
                    class="mt-2"
                />
            </div>
            <div
                class="col-span-12 lg:col-span-4 flex items-start lg:justify-end hide-when-empty"
            >
                <slot name="actions" />
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
const props = defineProps<{
    trip: Trip | TripShare;
}>();
const mobileBannerImage = computed(() =>
    dataUtils.getTripBannerImageUrl(props.trip, 'sm'),
);
const desktopBannerImage = computed(() =>
    dataUtils.getTripBannerImageUrl(props.trip),
);
const isPublishedTrip = computed(
    () => 'isPublished' in props.trip && Boolean(props.trip.isPublished),
);
const hasDate = computed(() => Boolean(dataUtils.formatTripDate(props.trip)));
</script>

<style lang="scss">
@import '~/assets/theme/_breakpoints.scss';
@import '~/assets/theme/_eg-colors.scss';

.trip-header {
    &__banner {
        margin-top: calc(-1 * var(--page-container-padding));
        @media (min-width: $lg) {
            margin-top: 0;
        }
    }
    &__banner-image {
        &,
        & > img {
            aspect-ratio: 2 / 1;
            @media (min-width: $lg) {
                aspect-ratio: 3 / 1;
            }
        }
        > img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            object-position: center;
        }
    }
}
</style>
