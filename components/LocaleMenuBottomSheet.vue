<template>
    <BottomSheetMenu
        :menuItems="localeMenuItems"
        :isOpen="isOpen"
        @close="() => emit('close')"
    >
        <template v-if="showBack" #header>
            <button
                type="button"
                class="flex items-center gap-2 px-3 py-2 mb-1 rounded-lg text-sm font-medium text-color-light hover:text-color hover:bg-eg-brown-200/55 dark:hover:bg-surface-hover transition-colors cursor-pointer"
                @click="() => emit('back')"
            >
                <UIcon
                    name="i-material-symbols-light-arrow-back-rounded"
                    class="size-6 text-color-lighter shrink-0"
                />
                <span>{{ $t('ACTION_BACK') }}</span>
            </button>
        </template>
    </BottomSheetMenu>
</template>

<script setup lang="ts">
defineProps<{
    isOpen: boolean;
    showBack?: boolean;
}>();
const emit = defineEmits<{
    close: [];
    back: [];
}>();
const { localeMenuItems } = useLocaleMenuItems({
    close: () => emit('close'),
});
</script>
