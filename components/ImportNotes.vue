<!-- Notes of an import page -->
<template>
    <section
        class="relative overflow-hidden rounded-xl py-4 pl-11 pr-3 lg:py-5 lg:pl-19 lg:pr-5 bg-surface-subtle"
    >
        <!-- decoration: a solid circle with a serif "i" cut out -->
        <svg
            viewBox="0 0 96 96"
            aria-hidden="true"
            class="absolute -top-2.5 -left-4 size-14 lg:-top-4 lg:-left-7 lg:size-24 fill-eg-brown-400/14"
        >
            <path
                fill-rule="evenodd"
                d="M48 0a48 48 0 1 0 0 96a48 48 0 1 0 0-96zM47.5 20.5a5.5 5.5 0 1 1 0 11a5.5 5.5 0 1 1 0-11zM38 42L52 38.5V69.5C52 72 53 72.8 58 73.3V76H38V73.3C43 72.8 44 72 44 69.5V48C44 45.4 43 44.9 38 44.6z"
            />
        </svg>
        <ul
            class="list-disc list-outside pl-4 flex flex-col gap-1.5 text-sm leading-relaxed text-color-light"
        >
            <li v-for="(note, index) in notes" :key="index">
                {{ note }}
            </li>
        </ul>
    </section>
</template>

<script setup lang="ts">
defineProps<{
    notes: string[];
}>();
</script>
