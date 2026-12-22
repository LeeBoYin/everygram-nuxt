<template>
    <div
        :class="[
            'trip-card-skeleton animate-eg-skeleton rounded-xl border border-surface-border bg-surface-card flex flex-col overflow-hidden',
            { 'trip-card-skeleton--compact max-md:flex-row': compact },
        ]"
    >
        <USkeleton
            :class="[
                'trip-card-skeleton__image rounded-none w-full animate-none bg-surface-subtle',
                {
                    'max-md:size-20 max-md:shrink-0 max-md:self-center max-md:m-2 max-md:rounded-lg':
                        compact,
                },
            ]"
        />
        <div
            :class="[
                'p-4 lg:p-5 flex-1 min-w-0 flex flex-col gap-3',
                { 'max-md:py-2 max-md:pr-2 max-md:pl-0 max-md:gap-1': compact },
            ]"
        >
            <div class="flex flex-col gap-2">
                <USkeleton class="h-5 w-4/5 animate-none bg-surface-subtle" />
                <USkeleton class="h-4 w-28 animate-none bg-surface-subtle" />
            </div>
            <div class="pt-1 flex justify-between items-center">
                <USkeleton
                    class="h-6 w-16 rounded-md animate-none bg-surface-subtle"
                />
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
defineProps<{
    /** Matches TripCard's thumbnail-left row layout on phones. */
    compact?: boolean;
}>();
</script>

<style lang="scss">
.trip-card-skeleton {
    &__image {
        aspect-ratio: 2 / 1;
    }
}

@media (max-width: 767.98px) {
    .trip-card-skeleton--compact .trip-card-skeleton__image {
        aspect-ratio: 1;
    }
}
</style>
