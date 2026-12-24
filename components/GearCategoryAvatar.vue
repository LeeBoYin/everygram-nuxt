<template>
    <CategoryAvatar
        :size="size"
        :background-color="style.color"
        :icon="style.icon"
    />
</template>

<script setup lang="ts">
const props = defineProps<{
    category?: GearCategory;
    size: 'small' | 'medium' | 'large';
}>();

const { getCategoryStyle } = useGearCategoryList();
const style = computed(() => getCategoryStyle(props.category));
</script>
