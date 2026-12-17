<template>
    <div
        :class="[
            'gear-card-horizontal',
            'flex flex-col bg-white rounded-md shadow-sm',
            'p-2 lg:p-4',
            'gap-2',
        ]"
    >
        <div class="flex items-start justify-between">
            <GearLabel
                :gear="gear"
                :size="isLargeScreen ? 'lg' : 'md'"
                :photoClickable="photoClickable"
            />
            <slot name="actions">
                <GearActionsMenuButton
                    v-if="actionItems?.length"
                    :gear="gear"
                    :actions="actionItems"
                    @gear-edit="$emit('gear-edit', $event)"
                    @gear-edit-archive="$emit('gear-edit-archive', $event)"
                    @gear-edit-quantity="$emit('gear-edit-quantity', $event)"
                    @gear-add-to-gears="$emit('gear-add-to-gears', $event)"
                    @gear-archive="$emit('gear-archive', $event)"
                    @gear-unarchive="$emit('gear-unarchive', $event)"
                    @gear-delete="$emit('gear-delete', $event)"
                    @gear-remove="$emit('gear-remove', $event)"
                    class="gear-card-horizontal__actions"
                />
            </slot>
        </div>
        <div class="flex items-center justify-between gap-2">
            <slot name="info-left"></slot>
            <slot name="info-right"></slot>
        </div>
    </div>
</template>

<script setup lang="ts">
defineProps<{
    gear: Gear;
    actionItems?: GearAction[];
    photoClickable?: boolean;
}>();

defineEmits<{
    'gear-edit': [gear: Gear];
    'gear-edit-archive': [gear: Gear];
    'gear-edit-quantity': [gear: GearWithQuantity];
    'gear-add-to-gears': [gear: Gear];
    'gear-archive': [gear: Gear];
    'gear-unarchive': [gear: Gear];
    'gear-delete': [gear: Gear];
    'gear-remove': [gear: Gear];
}>();

const { isLargeScreen } = useDeviceMeta();
</script>

<style lang="scss">
@import '~/assets/theme/primeflex/core/_variables.scss';
.gear-card-horizontal {
    transition-property: box-shadow;
    transition-duration: 0.1s;
    transition-timing-function: ease-out;
    &__actions {
        position: relative;
        top: -0.25rem;
        right: -0.25rem;
        @media (min-width: $lg) {
            top: -0.5rem;
            right: -0.5rem;
        }
    }
}
</style>
