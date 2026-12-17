<template>
    <div
        :class="[
            'gear-card-horizontal-skeleton',
            'flex flex-col bg-white rounded-md shadow-sm',
            'p-2 lg:p-4',
            'gap-2',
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
            <USkeleton :class="[isLargeScreen ? 'w-24 h-24' : 'w-16 h-16']" />
            <!-- brand and name -->
            <div class="flex flex-col gap-2">
                <USkeleton class="h-3 w-16" />
                <USkeleton class="h-4 w-32" />
            </div>
        </div>
        <!-- bottom infos -->
        <div class="flex items-center justify-between gap-2">
            <USkeleton class="h-6 w-12" />
            <USkeleton class="h-6 w-16" />
        </div>
    </div>
</template>

<script setup lang="ts">
const { isLargeScreen } = useDeviceMeta();
</script>
