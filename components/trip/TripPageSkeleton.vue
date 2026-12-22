<template>
    <TripPageLayout class="trip-page-skeleton animate-eg-skeleton">
        <template #header>
            <div class="trip-header">
                <div class="trip-header__banner">
                    <USkeleton
                        class="trip-page-skeleton__banner w-full rounded-xl animate-none bg-surface-subtle"
                    />
                </div>
                <div class="grid grid-cols-12 gap-4 py-6">
                    <div class="col-span-12 lg:col-span-8 flex flex-col gap-2.5">
                        <USkeleton
                            class="h-8 w-56 rounded-md animate-none bg-surface-subtle"
                        />
                        <div class="flex items-center gap-2">
                            <USkeleton
                                class="h-6 w-44 rounded-md animate-none bg-surface-subtle"
                            />
                        </div>
                        <USkeleton
                            class="h-4 w-72 rounded-md animate-none bg-surface-subtle mt-1"
                        />
                    </div>
                    <div
                        class="hidden lg:flex col-span-4 items-start justify-end gap-2"
                    >
                        <USkeleton
                            class="h-10 w-24 rounded-lg animate-none bg-surface-subtle"
                        />
                        <USkeleton
                            class="size-10 rounded-lg animate-none bg-surface-subtle"
                        />
                    </div>
                </div>
            </div>
        </template>

        <template #side>
            <div class="bg-surface-card rounded-xl p-4 lg:p-5 flex flex-col gap-4">
                <div class="flex items-center justify-between">
                    <USkeleton
                        class="h-6 w-24 rounded-md animate-none bg-surface-subtle"
                    />
                    <USkeleton
                        class="h-6 w-16 rounded-md animate-none bg-surface-subtle"
                    />
                </div>
                <div class="flex flex-col gap-2.5">
                    <div
                        v-for="n in 5"
                        :key="n"
                        class="flex items-center justify-between gap-3"
                    >
                        <USkeleton
                            class="h-3.5 rounded-sm animate-none bg-surface-subtle"
                            :style="{ width: `${65 - n * 8}%` }"
                        />
                        <USkeleton
                            class="h-3.5 w-14 rounded-sm animate-none bg-surface-subtle shrink-0"
                        />
                    </div>
                </div>
                <div class="flex flex-col gap-1 pt-1">
                    <USkeleton
                        class="h-10 w-full rounded-t-lg rounded-b-none animate-none bg-surface-subtle"
                    />
                    <USkeleton
                        class="h-10 w-full rounded-b-lg rounded-t-none animate-none bg-surface-subtle"
                    />
                </div>
            </div>
        </template>

        <template #main>
            <div class="bg-surface-card rounded-xl p-4 lg:p-5 flex flex-col gap-5">
                <div class="flex items-center justify-between">
                    <USkeleton
                        class="h-6 w-20 rounded-md animate-none bg-surface-subtle"
                    />
                    <USkeleton
                        class="h-6 w-16 rounded-md animate-none bg-surface-subtle"
                    />
                </div>
                <div v-for="group in 2" :key="group" class="flex flex-col gap-3">
                    <div class="flex items-center justify-between">
                        <div class="flex items-center gap-2.5">
                            <USkeleton
                                class="size-8 rounded-full animate-none bg-surface-subtle"
                            />
                            <USkeleton
                                class="h-5 w-20 rounded-md animate-none bg-surface-subtle"
                            />
                        </div>
                        <USkeleton
                            class="h-4 w-14 rounded-md animate-none bg-surface-subtle"
                        />
                    </div>
                    <div class="lg:pl-12 flex flex-col divide-y divide-surface-border">
                        <div
                            v-for="row in 3"
                            :key="row"
                            class="py-3 flex items-center justify-between gap-3"
                        >
                            <div class="flex items-center gap-3 min-w-0 flex-1">
                                <USkeleton
                                    class="size-10 rounded-lg animate-none bg-surface-subtle shrink-0"
                                />
                                <div class="flex flex-col gap-1.5 flex-1">
                                    <USkeleton
                                        class="h-3.5 w-24 rounded-sm animate-none bg-surface-subtle"
                                    />
                                    <USkeleton
                                        class="h-4 w-44 max-w-full rounded-sm animate-none bg-surface-subtle"
                                    />
                                </div>
                            </div>
                            <USkeleton
                                class="h-6 w-14 rounded-md animate-none bg-surface-subtle shrink-0"
                            />
                        </div>
                    </div>
                </div>
            </div>
        </template>
    </TripPageLayout>
</template>

<style lang="scss">
@import '~/assets/theme/_breakpoints.scss';

.trip-page-skeleton {
    &__banner {
        aspect-ratio: 2 / 1;
        @media (min-width: $lg) {
            aspect-ratio: 3 / 1;
        }
    }
}
</style>
