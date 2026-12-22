<template>
    <div
        :class="[
            'flex flex-col items-center w-full py-6',
            {
                'pb-6': $slots.actions,
            },
        ]"
    >
        <img
            :src="imageSrc"
            :alt="title"
            class="w-full max-w-80 mb-4 object-contain mix-blend-multiply dark:mix-blend-screen dark:invert dark:hue-rotate-180 dark:opacity-80"
            width="240"
            height="240"
        />
        <div
            :class="[
                'flex flex-col gap-2 text-center',
                {
                    'mb-8': $slots.actions,
                },
            ]"
        >
            <h2 class="text-2xl font-bold">{{ title }}</h2>
            <p v-if="description">{{ description }}</p>
        </div>
        <div
            class="flex flex-col lg:flex-row-reverse items-stretch lg:items-center gap-2"
        >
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
