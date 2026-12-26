<!-- Something to do on an import page, with its button -->
<template>
    <div class="rounded-lg p-4 bg-surface-subtle flex items-start gap-2.5">
        <!-- everything else is indented past the number -->
        <ImportStepNumber v-if="step" :step="step" />
        <div
            class="flex-1 min-w-0 flex flex-col items-start gap-4 lg:flex-row lg:items-center lg:justify-between"
        >
            <div class="flex flex-col gap-1">
                <h2 class="text-base font-semibold text-color">
                    {{ title }}
                </h2>
                <p class="text-sm leading-relaxed text-color-light">
                    {{ description }}
                </p>
            </div>
            <slot />
        </div>
    </div>
</template>

<script setup lang="ts">
defineProps<{
    title: string;
    description: string;
    /** Number of the step, when the page has several of them in order */
    step?: number;
}>();
</script>
