<template>
    <div
        :class="[
            'gear-photo flex items-center justify-center rounded-lg overflow-hidden border border-surface-border/70',
            {
                'bg-surface-subtle text-color-lightest': !displayImageUrl,
                'w-12 h-12': !size || size === 'xs',
                'w-16 h-16': size === 'sm',
                'w-24 h-24': size === 'md',
                'cursor-pointer': isEnlargable,
            },
        ]"
        :role="isEnlargable ? 'button' : undefined"
        @click="isEnlargable && openGearCardDialog(gear)"
    >
        <img
            v-if="displayImageUrl"
            :src="displayImageUrl"
            :alt="gear.name"
            class="gear-photo__img"
            loading="lazy"
        />
        <UIcon
            v-else
            :name="getCategoryIconName(gearCategoryIcon)"
            class="size-7"
        />
    </div>
</template>

<script setup lang="ts">
const props = defineProps<{
    gear: Gear;
    size?: 'xs' | 'sm' | 'md';
    clickable?: boolean;
}>();
const gearCategoryIcon = computed(
    () =>
        (
            constants.GEAR_CATEGORIES[props.gear.category] ??
            constants.GEAR_CATEGORIES.others
        ).icon,
);
const displayImageUrl = computed(() => {
    const thumbnailSize = props.size === 'md' ? 'sm' : 'xs';
    return dataUtils.getGearPhotoUrl(props.gear, thumbnailSize);
});
const { openGearCardDialog } = useGearCardDialog();
const isEnlargable = computed(() => {
    return !!(props.clickable !== false && displayImageUrl.value);
});
</script>

<style scoped lang="scss">
.gear-photo {
    &__img {
        width: 100%;
        height: 100%;
        object-fit: cover;
    }
}
</style>
