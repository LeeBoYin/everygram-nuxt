<template>
    <PrimeDialog
        :visible="isOpen"
        modal
        class="mx-2"
        :dismissableMask="true"
        @update:visible="(value: boolean) => !value && $emit('close')"
    >
        <template #container>
            <PrimeMenu
                :model="menuItems"
                @click="$emit('close')"
                class="rounded-lg p-4"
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
        </template>
    </PrimeDialog>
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
