<!-- Header of the user's own trip on phones. Desktop: `TripDesktopHeader` -->
<template>
    <div class="trip-header">
        <div class="trip-header__banner group/cover relative">
            <!-- banner image -->
            <picture class="trip-header__banner-image">
                <img
                    v-if="trip.bannerImage"
                    :src="dataUtils.getTripBannerImageUrl(trip, 'md')"
                    alt="Trip Banner Image"
                    class="rounded-xl"
                />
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
            <TripCoverActions :trip="trip" class="absolute bottom-3 right-3" />
        </div>
        <div class="py-6">
            <!-- title -->
            <h1 class="text-2xl font-semibold text-color">
                {{ trip.title }}
            </h1>
            <!-- public tag & trip date -->
            <div
                v-if="trip.isPublished || hasDate"
                class="flex flex-wrap items-center gap-2 mt-2"
            >
                <span
                    v-if="trip.isPublished"
                    class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-sm font-normal bg-surface-card text-color-light border border-surface-border"
                >
                    <UIcon
                        name="i-material-symbols-light-link-2-rounded"
                        class="size-4 shrink-0"
                    />
                    <span>{{ $t('LABEL_PUBLISHED') }}</span>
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
    </div>
</template>

<script setup lang="ts">
const props = defineProps<{
    trip: Trip;
}>();
const hasDate = computed(() => Boolean(dataUtils.formatTripDate(props.trip)));
</script>

<style lang="scss">
.trip-header {
    &__banner {
        margin-top: calc(-1 * var(--page-container-padding));
    }
    &__banner-image {
        &,
        & > img {
            aspect-ratio: 2 / 1;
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
