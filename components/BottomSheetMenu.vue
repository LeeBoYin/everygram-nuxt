<template>
    <BottomSheet :isOpen="isOpen" @close="$emit('close')">
        <div class="flex flex-col gap-0.5">
            <button
                v-for="(item, idx) in menuItems"
                :key="idx"
                type="button"
                class="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-left text-base text-color hover:bg-eg-brown-200/55 active:bg-eg-brown-200/80 transition-colors cursor-pointer"
                @click="onItemClick(item)"
            >
                <UIcon
                    v-if="item.icon && item.icon.startsWith('i-')"
                    :name="item.icon"
                    class="size-5 text-color-lighter shrink-0"
                />
                <i
                    v-else-if="item.icon"
                    :class="item.icon"
                    class="shrink-0 text-color-lighter"
                />
                <span>{{ item.label }}</span>
            </button>
        </div>
    </BottomSheet>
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
