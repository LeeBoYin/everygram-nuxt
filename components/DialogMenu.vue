<template>
    <UModal
        :open="isOpen"
        :ui="{ content: 'sm:max-w-sm p-2 rounded-xl bg-surface-overlay' }"
        @update:open="(value: boolean) => !value && $emit('close')"
    >
        <template #content>
            <div class="flex flex-col gap-0.5">
                <template v-for="(item, idx) in menuItems" :key="idx">
                    <div
                        v-if="item.separated || (item.color === 'error' && idx > 0 && menuItems[idx - 1]?.color !== 'error')"
                        class="my-1 h-px bg-surface-border"
                    />
                    <button
                        type="button"
                        :class="[
                            'flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-left text-base transition-colors cursor-pointer',
                            item.color === 'error'
                                ? 'text-danger hover:bg-[#fdf4f3] active:bg-[#fae8e6] dark:hover:bg-[#e5928c]/15 dark:active:bg-[#e5928c]/22'
                                : 'text-color hover:bg-eg-brown-200/55 active:bg-eg-brown-200/80 dark:hover:bg-surface-hover dark:active:bg-surface-subtle',
                        ]"
                        @click="onItemClick(item)"
                    >
                        <UIcon
                            v-if="item.icon && item.icon.startsWith('i-')"
                            :name="item.icon"
                            :class="[
                                'size-5 shrink-0',
                                item.color === 'error'
                                    ? 'opacity-80'
                                    : 'text-color-lighter',
                            ]"
                        />
                        <i
                            v-else-if="item.icon"
                            :class="item.icon"
                            class="shrink-0 text-color-lighter"
                        />
                        <span>{{ item.label }}</span>
                    </button>
                </template>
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
