<template>
    <BottomSheetMenu
        :menuItems="localeMenuItems"
        :isOpen="isOpen"
        :show-back="showBack"
        @close="emit('close')"
        @back="emit('back')"
    />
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
