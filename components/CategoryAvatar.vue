<template>
    <div
        :class="['category-avatar', `category-avatar--${size}`]"
        :style="{
            backgroundColor,
        }"
    >
        <UIcon
            :name="getCategoryIconName(icon)"
            class="category-avatar__icon"
        />
    </div>
</template>

<script setup lang="ts">
const props = defineProps<{
    icon: string;
    size: 'small' | 'medium' | 'large';
    backgroundColor: string;
}>();
</script>

<style lang="scss">
.category-avatar {
    display: flex;
    flex: 0 0 auto; // avoid shrinking
    justify-content: center;
    align-items: center;
    border-radius: 50%;
    color: white;
    --icon-size: 1rem;
    &--small {
        width: 1.4rem;
        height: 1.4rem;
        --icon-size: 1em;
    }
    &--medium {
        width: 2.2rem;
        height: 2.2rem;
        --icon-size: 1.2rem;
    }
    &--large {
        width: 3rem;
        height: 3rem;
        --icon-size: 2rem;
    }
    &__icon {
        font-size: var(--icon-size);
    }
}
</style>
