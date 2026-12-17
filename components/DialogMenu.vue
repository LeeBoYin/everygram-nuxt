<template>
    <UModal
        :open="isOpen"
        :ui="{ content: 'sm:max-w-sm mx-2 p-4 rounded-lg' }"
        @update:open="(value: boolean) => !value && $emit('close')"
    >
        <template #content>
            <div class="flex flex-col gap-1 rounded-lg overflow-hidden">
                <button
                    v-for="(item, idx) in menuItems"
                    :key="idx"
                    type="button"
                    class="flex items-center gap-3 w-full px-4 py-4 text-left text-color bg-surface-100 dark:bg-surface-700 hover:bg-surface-300 dark:hover:bg-surface-500 transition-colors cursor-pointer"
                    @click="onItemClick(item)"
                >
                    <i v-if="item.icon" :class="item.icon" class="shrink-0" />
                    <span>{{ item.label }}</span>
                </button>
            </div>
        </template>
    </UModal>
</template>

<script setup lang="ts">
defineProps<{
    menuItems: AppMenuItem[];
    isOpen: boolean;
}>();

const emit = defineEmits<{
    close: [];
}>();

const onItemClick = (item: AppMenuItem) => {
    item.command?.();
    emit('close');
};
</script>
