<template>
    <div
        :class="[
            'gear-card-horizontal group',
            // iOS shows the focus ring after coming back from the keyboard
            { 'cursor-pointer max-lg:pointer-coarse:outline-none': clickable },
            // out of the sticky headers when browsing with the arrow keys
            'scroll-mt-50 scroll-mb-8',
            'flex flex-col justify-between h-full',
            'bg-surface-card rounded-xl border',
            isActive
                ? 'border-primary ring-3 ring-primary/12 outline-none'
                : 'border-surface-border hover:border-surface-border-strong',
            'hover:bg-eg-brown-50 dark:hover:bg-surface-hover transition-colors duration-300 ease-out',
            'p-2 lg:p-4 gap-2.5 lg:gap-3',
        ]"
        :role="clickable ? 'button' : undefined"
        :tabindex="clickable ? 0 : undefined"
        :aria-pressed="clickable ? !!isActive : undefined"
        :data-gear-id="clickable ? gear.id : undefined"
        @click="clickable && $emit('gear-click', gear)"
        @keydown.enter.self="clickable && $emit('gear-click', gear)"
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
                        @gear-edit-quantity="
                            $emit('gear-edit-quantity', $event)
                        "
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
    /** Emits `gear-click` */
    clickable?: boolean;
    /** The gear is open in the docked panel */
    isActive?: boolean;
}>();

defineEmits<{
    'gear-click': [gear: Gear];
    'gear-edit': [gear: Gear];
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
