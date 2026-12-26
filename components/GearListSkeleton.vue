<!-- The gear library while loading, laid out like `GearLibraryToolbar` and
     `GearLibrarySections` so nothing moves once the gears are there -->
<template>
    <div class="flex flex-col gap-4 lg:gap-6">
        <!-- desktop toolbar -->
        <div class="@container hidden lg:block animate-eg-skeleton">
            <div class="grid grid-cols-12 gap-6 items-center">
                <div class="hidden @min-[60rem]:block col-span-2 px-2.5">
                    <USkeleton
                        class="h-5 w-20 rounded-md animate-none bg-surface-subtle"
                    />
                </div>
                <div
                    class="col-span-12 @min-[60rem]:col-span-10 flex items-center justify-between gap-2.5"
                >
                    <USkeleton
                        class="h-11 flex-1 min-w-0 max-w-80 rounded-lg animate-none bg-surface-subtle"
                    />
                    <div class="flex items-center gap-2.5">
                        <USkeleton
                            v-for="i in 3"
                            :key="i"
                            class="h-11 w-32 first:w-36 rounded-lg animate-none bg-surface-subtle"
                        />
                    </div>
                </div>
            </div>
        </div>

        <div class="@container">
            <div class="grid grid-cols-12 gap-4 lg:gap-6">
                <!-- desktop category index -->
                <aside
                    class="hidden lg:@min-[60rem]:block col-span-2 pr-6 animate-eg-skeleton"
                >
                    <div class="flex flex-col gap-0.5">
                        <div
                            v-for="category in categoryKeys"
                            :key="category"
                            class="flex items-center gap-3 px-2.5 py-2"
                        >
                            <USkeleton
                                class="size-[2.2rem] rounded-full shrink-0 animate-none bg-surface-subtle"
                            />
                            <USkeleton
                                class="h-4 w-16 rounded-md animate-none bg-surface-subtle"
                            />
                        </div>
                    </div>
                    <USkeleton
                        class="mt-4 h-11 w-full rounded-lg animate-none bg-surface-subtle"
                    />
                </aside>

                <!-- grouped gear cards -->
                <div
                    class="col-span-12 lg:@min-[60rem]:col-span-10 flex flex-col gap-4"
                >
                    <div
                        v-for="section in 2"
                        :key="section"
                        class="flex flex-col gap-3 mb-5 lg:mb-6"
                    >
                        <!-- category header, as high as with its button -->
                        <div
                            class="flex items-center gap-2 lg:gap-3 h-9 lg:h-14 animate-eg-skeleton"
                        >
                            <USkeleton
                                class="size-[1.4rem] lg:size-[2.2rem] rounded-full shrink-0 animate-none bg-surface-subtle"
                            />
                            <USkeleton
                                class="h-5 w-20 rounded-md animate-none bg-surface-subtle"
                            />
                            <USkeleton
                                class="h-4 w-6 rounded-md animate-none bg-surface-subtle"
                            />
                        </div>
                        <GearCardList :gears="fakeGears">
                            <template #gear-card>
                                <GearCardHorizontalSkeleton />
                            </template>
                        </GearCardList>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
const { categoryKeys } = useGearCategoryList();
const fakeGears = Array.from({ length: 3 }, (_, index) => ({
    id: `${index}`,
})) as Gear[];
</script>
