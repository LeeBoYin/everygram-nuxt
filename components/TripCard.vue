<template>
    <div
        :class="[
            'trip-card group relative rounded-xl overflow-hidden bg-surface-card flex flex-col w-full h-full',
            'border border-surface-border hover:border-surface-border-strong hover:bg-eg-brown-50 dark:hover:bg-surface-hover',
            'transition-colors duration-300 ease-out',
            { 'trip-card--compact max-md:flex-row': compact },
        ]"
    >
        <!-- card image -->
        <picture
            :class="[
                'trip-card__image relative bg-surface-subtle',
                {
                    'max-md:size-20 max-md:shrink-0 max-md:self-center max-md:m-2 max-md:rounded-lg max-md:overflow-hidden':
                        compact,
                },
            ]"
        >
            <img
                v-if="trip.bannerImage"
                :src="trip.bannerImage.url"
                alt="Trip Banner"
            />
            <template v-else>
                <img
                    :src="constants.DEFAULT_TRIP_BANNER_IMAGE_PATH"
                    alt="Trip Banner"
                    class="dark:hidden"
                />
                <img
                    :src="constants.DEFAULT_TRIP_BANNER_IMAGE_DARK_PATH"
                    alt="Trip Banner"
                    class="hidden dark:block"
                />
            </template>
            <!-- public label -->
            <span
                v-if="props.isPublic"
                :class="[
                    'absolute top-3 left-3 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-sm font-normal bg-surface-card/90 text-color-light border border-surface-border/70 backdrop-blur-xs dark:bg-[#221f1c]/90 dark:text-color-light',
                    { 'max-md:hidden': compact },
                ]"
            >
                <UIcon
                    name="i-material-symbols-light-language"
                    class="size-4 shrink-0"
                />
                <span>{{ $t('LABEL_PUBLIC') }}</span>
            </span>
        </picture>
        <!-- card actions -->
        <div
            v-if="$slots.actions"
            :class="[
                'trip-card__actions absolute top-2 right-2',
                { 'max-md:top-1 max-md:right-1': compact },
            ]"
        >
            <slot name="actions" />
        </div>
        <div
            :class="[
                'p-3 lg:p-5 flex-1 min-w-0 flex flex-col justify-between gap-3',
                { 'max-md:pl-0 max-md:py-2 max-md:pr-2 max-md:gap-1': compact },
            ]"
        >
            <div
                :class="[
                    'flex flex-col gap-1.5',
                    { 'max-md:gap-0.5 max-md:pr-9': compact },
                ]"
            >
                <!-- trip title -->
                <h3
                    :class="[
                        'text-base font-semibold text-color group-hover:text-eg-blue-700 dark:group-hover:text-[#9eb2c9] transition-colors line-clamp-2 leading-snug',
                        { 'max-md:line-clamp-1': compact },
                    ]"
                >
                    {{ trip.title }}
                </h3>
                <!-- trip date -->
                <div class="text-sm text-color-light tabular-nums truncate">
                    <template v-if="trip.startDate">
                        {{ trip.startDate }}
                        <template v-if="trip.dateMode === 'multi'">
                            · {{ $t('INFO_DAYS', { num: days }, days) }}
                        </template>
                    </template>
                    <template v-else>
                        <span class="text-color-lightest">-</span>
                    </template>
                </div>
            </div>
            <div class="flex justify-between items-center gap-2 pt-1">
                <!-- pack weight -->
                <div class="flex items-center gap-2 min-w-0">
                    <GearWeightTag :weight="props.packWeight || 0" size="sm" />
                    <!-- public label (compact phone layout) -->
                    <span
                        v-if="compact && props.isPublic"
                        class="md:hidden inline-flex items-center gap-1 text-sm text-color-light"
                    >
                        <UIcon
                            name="i-material-symbols-light-language"
                            class="size-4 shrink-0"
                        />
                        <span>{{ $t('LABEL_PUBLIC') }}</span>
                    </span>
                </div>
                <!-- owner label -->
                <UserLabel
                    v-if="props.owner"
                    :user="props.owner"
                    avatar-size="xs"
                    class="text-sm text-color-light"
                />
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
const props = defineProps<{
    trip: Trip | TripShare;
    packWeight?: number;
    isPublic?: boolean;
    owner?: UserInfo;
    /** Thumbnail-left row layout on phones. */
    compact?: boolean;
}>();

const days = computed(() => dataUtils.getTripDays(props.trip));
</script>

<style lang="scss">
.trip-card {
    &__image {
        &,
        & > img {
            aspect-ratio: 2 / 1;
        }
        background-size: cover;
        background-position: center;
        > img {
            width: 100%;
            height: 100%;
            object-fit: cover;
        }
    }
}

@media (max-width: 767.98px) {
    .trip-card--compact .trip-card__image {
        &,
        & > img {
            aspect-ratio: 1;
        }
    }
}
</style>
