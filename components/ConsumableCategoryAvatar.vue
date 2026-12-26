<template>
    <CategoryAvatar
        :size="size"
        :background-color="style.color"
        :icon="style.icon"
    />
</template>

<script setup lang="ts">
const props = defineProps<{
    category?: ConsumableCategory;
    size: 'small' | 'medium' | 'large';
}>();

const { getCategoryStyle } = useConsumableCategoryList();
const style = computed(() => getCategoryStyle(props.category));
</script>
