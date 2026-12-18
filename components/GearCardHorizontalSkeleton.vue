<template>
    <div
        :class="[
            'gear-card-horizontal-skeleton animate-eg-skeleton',
            'flex flex-col bg-surface-card rounded-xl border border-surface-border',
            'p-3.5 lg:p-4 gap-3',
        ]"
    >
        <!-- main -->
        <div
            :class="[
                'flex items-center min-w-0',
                isLargeScreen ? 'gap-4' : 'gap-2',
            ]"
        >
            <!-- photo -->
            <USkeleton
                :class="[
                    'rounded-lg shrink-0 animate-none bg-surface-subtle',
                    isLargeScreen ? 'w-24 h-24' : 'w-16 h-16',
                ]"
            />
            <!-- brand and name -->
            <div class="flex flex-col gap-2 flex-1">
                <USkeleton
                    class="h-3.5 w-20 animate-none bg-surface-subtle"
                />
                <USkeleton
                    class="h-4 w-40 animate-none bg-surface-subtle"
                />
                <USkeleton
                    class="h-3.5 w-28 animate-none bg-surface-subtle"
                />
            </div>
        </div>
        <!-- bottom infos -->
        <div
            class="flex items-center justify-between gap-2 pt-2.5 border-t border-surface-border/60"
        >
            <USkeleton
                class="h-6 w-16 rounded-md animate-none bg-surface-subtle"
            />
            <USkeleton class="h-4 w-24 animate-none bg-surface-subtle" />
        </div>
    </div>
</template>

<script setup lang="ts">
const { isLargeScreen } = useDeviceMeta();
</script>
