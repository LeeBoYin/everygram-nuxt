<template>
    <BottomSheet :isOpen="isOpen" @close="$emit('close')">
        <PrimeMenu
            :model="menuItems"
            class="border-0"
            @click="$emit('close')"
            :pt="{
                menu: {
                    class: 'flex flex-col gap-1 rounded-lg overflow-hidden',
                },
                content: {
                    class: 'bg-surface-100 dark:bg-surface-700 hover:bg-surface-300 dark:hover:bg-surface-500',
                },
                action: { class: 'py-4' },
            }"
        />
    </BottomSheet>
</template>

<script setup lang="ts">
import type { MenuItem } from 'primevue/menuitem';

const props = defineProps<{
    menuItems: MenuItem[];
    isOpen: boolean;
}>();

const emit = defineEmits<{
    close: [];
}>();
</script>
