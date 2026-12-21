<template>
    <div class="flex flex-col gap-4 lg:gap-6 animate-eg-skeleton">
        <!-- desktop toolbar skeleton -->
        <div class="hidden lg:grid grid-cols-12 gap-6 items-center">
            <div class="col-span-3">
                <USkeleton
                    class="h-5 w-24 rounded-md animate-none bg-surface-subtle"
                />
            </div>
            <div class="col-span-9 flex items-center justify-between gap-3">
                <USkeleton
                    class="h-11 w-64 rounded-lg animate-none bg-surface-subtle"
                />
                <div class="flex items-center gap-2.5">
                    <USkeleton
                        class="h-11 w-28 rounded-lg animate-none bg-surface-subtle"
                    />
                    <USkeleton
                        class="h-11 w-28 rounded-lg animate-none bg-surface-subtle"
                    />
                    <USkeleton
                        class="h-11 w-28 rounded-lg animate-none bg-surface-subtle"
                    />
                </div>
            </div>
        </div>

        <!-- sidebar + grouped gear card grid -->
        <div class="grid grid-cols-12 gap-4 lg:gap-6">
            <!-- desktop category sidebar skeleton -->
            <aside class="hidden lg:flex lg:col-span-3 flex-col gap-2">
                <div
                    v-for="i in 8"
                    :key="i"
                    class="flex items-center gap-3 px-2.5 py-2"
                >
                    <USkeleton
                        class="size-9 rounded-full shrink-0 animate-none bg-surface-subtle"
                    />
                    <USkeleton
                        class="h-4 w-24 rounded-md animate-none bg-surface-subtle"
                    />
                </div>
            </aside>

            <!-- main gear list skeleton -->
            <div class="col-span-12 lg:col-span-9 flex flex-col gap-6">
                <div
                    v-for="section in 2"
                    :key="section"
                    class="flex flex-col gap-3"
                >
                    <!-- category header skeleton -->
                    <div class="flex items-center gap-2.5 py-1.5">
                        <USkeleton
                            class="size-6 lg:size-9 rounded-full shrink-0 animate-none bg-surface-subtle"
                        />
                        <USkeleton
                            class="h-5 w-24 rounded-md animate-none bg-surface-subtle"
                        />
                        <USkeleton
                            class="h-4 w-8 rounded-md animate-none bg-surface-subtle"
                        />
                    </div>

                    <!-- cards grid -->
                    <div
                        class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3"
                    >
                        <div
                            v-for="card in 3"
                            :key="card"
                            class="rounded-xl border border-surface-border bg-surface-card p-2 lg:p-4 flex flex-col gap-2.5 lg:gap-3"
                        >
                            <div class="flex items-start gap-3">
                                <USkeleton
                                    class="size-14 lg:size-16 rounded-lg shrink-0 animate-none bg-surface-subtle"
                                />
                                <div class="flex-1 flex flex-col gap-2 pt-0.5">
                                    <USkeleton
                                        class="h-3.5 w-20 rounded-md animate-none bg-surface-subtle"
                                    />
                                    <USkeleton
                                        class="h-4 w-4/5 rounded-md animate-none bg-surface-subtle"
                                    />
                                    <USkeleton
                                        class="h-3.5 w-3/5 rounded-md animate-none bg-surface-subtle"
                                    />
                                </div>
                            </div>
                            <div
                                class="flex items-center justify-between gap-2 pt-2.5 border-t border-surface-border/60"
                            >
                                <USkeleton
                                    class="h-6 w-14 rounded-md animate-none bg-surface-subtle"
                                />
                                <USkeleton
                                    class="h-4 w-28 rounded-md animate-none bg-surface-subtle"
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>
