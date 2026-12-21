<template>
    <div
        :class="[
            'gear-card-horizontal group',
            { 'cursor-pointer': photoClickable },
            'flex flex-col justify-between h-full',
            'bg-surface-card rounded-xl border border-surface-border',
            'hover:border-surface-border-strong hover:bg-eg-brown-50 dark:hover:bg-surface-hover transition-colors duration-300 ease-out',
            'p-2 lg:p-4 gap-2.5 lg:gap-3',
        ]"
        :role="photoClickable ? 'button' : undefined"
        @click="photoClickable && openGearCardDialog(gear)"
    >
        <div class="flex items-start justify-between gap-2">
            <GearLabel
                :gear="gear"
                :size="isLargeScreen ? 'lg' : 'md'"
                :photoClickable="false"
            />
            <div @click.stop>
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
                        class="gear-card-horizontal__actions shrink-0"
                    />
                </slot>
            </div>
        </div>
        <div
            class="flex items-center justify-between gap-2 pt-2.5 border-t border-surface-border/60"
        >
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
const { openGearCardDialog } = useGearCardDialog();
</script>

<style lang="scss">
@import '~/assets/theme/_breakpoints.scss';
.gear-card-horizontal {
    &__actions {
        position: relative;
        top: -0.25rem;
        right: -0.25rem;
        @media (min-width: $lg) {
            top: -0.35rem;
            right: -0.35rem;
        }
    }
}
</style>
