<template>
    <div
        :class="[
            'trip-card group rounded-xl overflow-hidden bg-surface-card flex flex-col w-full h-full',
            'border border-surface-border hover:border-surface-border-strong hover:bg-eg-brown-50 dark:hover:bg-surface-hover',
            'transition-colors duration-300 ease-out',
        ]"
    >
        <!-- card image -->
        <picture
            class="trip-card__image relative bg-surface-subtle"
            :style="{
                viewTransitionName: `trip-image-${trip.id}`,
            }"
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
                class="absolute top-3 left-3 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-sm font-normal bg-surface-card/90 text-color-light border border-surface-border/70 backdrop-blur-xs dark:bg-[#221f1c]/90 dark:text-color-light"
            >
                <UIcon
                    name="i-material-symbols-light-language"
                    class="size-4 shrink-0"
                />
                <span>{{ $t('LABEL_PUBLIC') }}</span>
            </span>
            <!-- card actions -->
            <div
                v-if="$slots.actions"
                class="trip-card__actions absolute top-2 right-2"
            >
                <slot name="actions" />
            </div>
        </picture>
        <div class="p-3 lg:p-5 flex-1 flex flex-col justify-between gap-3">
            <div class="flex flex-col gap-1.5">
                <!-- trip title -->
                <h3
                    class="text-base font-semibold text-color group-hover:text-eg-blue-700 dark:group-hover:text-[#9eb2c9] transition-colors line-clamp-2 leading-snug"
                    :style="{
                        viewTransitionName: `trip-title-${trip.id}`,
                    }"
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
                <GearWeightTag :weight="props.packWeight || 0" size="sm" />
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
</style>
