<template>
    <div
        class="trip-card-skeleton rounded-md shadow-sm bg-white flex flex-col overflow-hidden"
    >
        <USkeleton class="trip-card-skeleton__image rounded-none w-full" />
        <div class="px-6 py-4">
            <USkeleton class="h-6 w-full mb-4" />
            <USkeleton class="h-4 w-20 mb-4" />
            <USkeleton class="h-6 w-8" />
        </div>
    </div>
</template>

<style lang="scss">
.trip-card-skeleton {
    &__image {
        aspect-ratio: 2 / 1;
    }
}
</style>
