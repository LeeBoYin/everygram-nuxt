<template>
    <div :class="['flex flex-col items-center w-full py-3 lg:py-6']">
        <img
            :src="imageSrc"
            :alt="title"
            class="h-[clamp(7.5rem,24dvh,12rem)] w-auto max-w-full mb-2 lg:h-auto lg:w-full lg:max-w-80 lg:mb-4 object-contain mix-blend-multiply dark:mix-blend-screen dark:invert dark:hue-rotate-180 dark:opacity-80"
            width="240"
            height="240"
        />
        <div
            :class="[
                'flex flex-col gap-1 lg:gap-2 text-center',
                {
                    'mb-4 lg:mb-8': $slots.actions,
                },
            ]"
        >
            <h2 class="text-base lg:text-2xl font-bold">{{ title }}</h2>
            <p v-if="description">{{ description }}</p>
        </div>
        <div class="flex flex-col lg:flex-row-reverse items-center gap-2">
            <slot name="actions" />
        </div>
    </div>
</template>

<script setup lang="ts">
const props = defineProps<{
    title: string;
    description?: string;
    imageSrc: string;
}>();
</script>
