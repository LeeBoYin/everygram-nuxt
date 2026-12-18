<template>
    <DialogMenu
        :menuItems="themeMenuItems"
        :isOpen="isOpen"
        @close="() => emit('close')"
    />
</template>

<script lang="ts" setup>
defineProps<{
    isOpen: boolean;
}>();
const emit = defineEmits<{
    close: [];
}>();
const { themeMenuItems } = useThemeMenuItems({
    close: () => emit('close'),
});
</script>
