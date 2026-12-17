<template>
    <div
        class="trip-card-skeleton rounded-md shadow-sm bg-white flex flex-col overflow-hidden"
    >
        <PrimeSkeleton
            class="trip-card-skeleton__image rounded-none"
            height=""
        ></PrimeSkeleton>
        <div class="px-6 py-4">
            <PrimeSkeleton height="1.5rem" class="mb-4" />
            <PrimeSkeleton width="5rem" class="mb-4" />
            <PrimeSkeleton height="1.625rem" width="2rem" />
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
