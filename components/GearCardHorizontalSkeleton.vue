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
            <PrimeSkeleton
                :class="[isLargeScreen ? 'w-6rem h-6rem' : 'w-4rem h-4rem']"
            />
            <!-- brand and name -->
            <div class="flex flex-col gap-2">
                <PrimeSkeleton height="0.75rem" width="4rem" />
                <PrimeSkeleton height="1rem" width="8rem" />
            </div>
        </div>
        <!-- bottom infos -->
        <div class="flex items-center justify-between gap-2">
            <PrimeSkeleton height="1.5rem" width="3rem" />
            <PrimeSkeleton height="1.5rem" width="4rem" />
        </div>
    </div>
</template>

<script setup lang="ts">
const { isLargeScreen } = useDeviceMeta();
</script>
