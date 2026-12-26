<!-- One card on /design-system: what it is called and where it is used -->
<template>
    <div class="flex flex-col gap-3">
        <div>
            <h4 class="text-sm font-semibold text-color">
                {{ name }}
                <code
                    class="ml-1 text-xs font-normal bg-surface-subtle px-1.5 py-0.5 rounded break-all"
                    >{{ component }}</code
                >
            </h4>
            <p class="text-xs text-color-light mt-0.5">用在：{{ usedIn }}</p>
        </div>
        <slot />
    </div>
</template>

<script setup lang="ts">
defineProps<{ name: string; component: string; usedIn: string }>();
</script>
