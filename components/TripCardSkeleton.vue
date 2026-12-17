<template>
    <div
        class="trip-card-skeleton animate-eg-skeleton rounded-xl border border-surface-border bg-surface-card flex flex-col overflow-hidden"
    >
        <USkeleton
            class="trip-card-skeleton__image rounded-none w-full animate-none bg-surface-subtle"
        />
        <div class="p-4 lg:p-5 flex flex-col gap-3">
            <div class="flex flex-col gap-2">
                <USkeleton
                    class="h-5 w-4/5 animate-none bg-surface-subtle"
                />
                <USkeleton
                    class="h-4 w-28 animate-none bg-surface-subtle"
                />
            </div>
            <div
                class="pt-2 border-t border-surface-border/60 flex justify-between items-center"
            >
                <USkeleton
                    class="h-6 w-16 rounded-md animate-none bg-surface-subtle"
                />
            </div>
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
