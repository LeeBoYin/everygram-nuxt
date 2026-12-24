<template>
    <TripPageLayout class="trip-page-skeleton animate-eg-skeleton">
        <template #header>
            <!-- phones -->
            <div class="trip-header lg:hidden">
                <div class="trip-header__banner">
                    <USkeleton
                        class="aspect-2/1 w-full rounded-xl animate-none bg-surface-subtle"
                    />
                </div>
                <div class="py-6 flex flex-col gap-2.5">
                    <USkeleton
                        class="h-8 w-56 rounded-md animate-none bg-surface-subtle"
                    />
                    <USkeleton
                        class="h-6 w-44 rounded-md animate-none bg-surface-subtle"
                    />
                    <USkeleton
                        class="h-4 w-72 rounded-md mt-1 animate-none bg-surface-subtle"
                    />
                </div>
            </div>
            <!-- desktop -->
            <div
                class="hidden lg:grid grid-cols-12 gap-4 mb-6 bg-surface-card rounded-xl"
            >
                <div class="col-span-8 flex flex-col justify-between gap-5 p-5">
                    <div class="flex flex-col gap-3">
                        <div class="flex items-center gap-2 h-10">
                            <USkeleton
                                class="h-8 w-56 mr-auto rounded-md animate-none bg-surface-subtle"
                            />
                            <USkeleton
                                class="h-10 w-24 rounded-lg animate-none bg-surface-subtle"
                            />
                            <USkeleton
                                class="size-10 rounded-lg animate-none bg-surface-subtle"
                            />
                        </div>
                        <USkeleton
                            class="h-6 w-44 rounded-md animate-none bg-surface-subtle"
                        />
                        <USkeleton
                            class="h-4 w-72 rounded-md animate-none bg-surface-subtle"
                        />
                    </div>
                    <USkeleton
                        class="size-18 rounded-xl animate-none bg-surface-subtle"
                    />
                </div>
                <div class="col-span-4 py-3 pr-3">
                    <USkeleton
                        class="aspect-video max-h-60 w-full rounded-lg animate-none bg-surface-subtle"
                    />
                </div>
            </div>
        </template>

        <template #side>
            <div
                class="bg-surface-card rounded-xl p-4 lg:p-5 flex flex-col gap-4"
            >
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
            <div
                class="bg-surface-card rounded-xl p-4 lg:p-5 flex flex-col gap-5"
            >
                <div class="flex items-center justify-between">
                    <USkeleton
                        class="h-6 w-20 rounded-md animate-none bg-surface-subtle"
                    />
                    <USkeleton
                        class="h-6 w-16 rounded-md animate-none bg-surface-subtle"
                    />
                </div>
                <div
                    v-for="group in 2"
                    :key="group"
                    class="flex flex-col gap-3"
                >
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
                    <div
                        class="lg:pl-12 flex flex-col divide-y divide-surface-border"
                    >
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
