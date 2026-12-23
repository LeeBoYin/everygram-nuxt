<template>
    <MoreActionsMenuButton
        text
        :size="size ?? 'small'"
        :items="
            _filter([
                props.actions.includes('edit') && {
                    icon: 'i-material-symbols-light-edit-outline-rounded',
                    label: $t('ACTION_EDIT'),
                    command: () => emit('gear-edit', props.gear),
                },
                props.actions.includes('edit-qty') &&
                    props.hasQuantity && {
                        icon: 'i-material-symbols-light-numbers-rounded',
                        label: $t('ACTION_EDIT_QUANTITY'),
                        command: () =>
                            emit(
                                'gear-edit-quantity',
                                props.gear as GearWithQuantity,
                            ),
                    },
                props.actions.includes('add-to-gears') &&
                    props.gear.isForOneTrip && {
                        icon: 'i-material-symbols-light-add-rounded',
                        label: $t('ACTION_ADD_TO_GEARS'),
                        command: () => emit('gear-add-to-gears', props.gear),
                    },
                props.actions.includes('move-to-gears') && {
                    icon: 'i-material-symbols-light-arrow-upward-rounded',
                    label: $t('ACTION_MOVE_TO_GEARS'),
                    command: () => emit('gear-move-to-gears', props.gear),
                },
                props.actions.includes('move-to-worn') &&
                    constants.WEARABLE_GEAR_CATEGORY_KEYS.includes(
                        props.gear.category,
                    ) && {
                        icon: 'i-material-symbols-light-arrow-downward-rounded',
                        label: $t('ACTION_MOVE_TO_WORN'),
                        command: () => emit('gear-move-to-worn', props.gear),
                    },
                props.actions.includes('archive') && {
                    icon: 'i-material-symbols-light-archive-outline-rounded',
                    label: $t('ACTION_ARCHIVE'),
                    command: () => emit('gear-archive', props.gear),
                },
                props.actions.includes('unarchive') && {
                    icon: 'i-material-symbols-light-unarchive-outline-rounded',
                    label: $t('ACTION_UNARCHIVE'),
                    command: () => emit('gear-unarchive', props.gear),
                },
                props.actions.includes('remove') && {
                    // a gear of only this trip is deleted with it
                    ...(props.gear.isForOneTrip
                        ? {
                              icon: 'i-material-symbols-light-delete-outline-rounded',
                              label: $t('ACTION_DELETE'),
                              color: 'error',
                          }
                        : {
                              icon: 'i-material-symbols-light-close-rounded',
                              label: $t('ACTION_REMOVE_FROM_TRIP'),
                          }),
                    separated: true,
                    command: () => emit('gear-remove', props.gear),
                },
                props.actions.includes('delete') && {
                    icon: 'i-material-symbols-light-delete-outline-rounded',
                    label: $t('ACTION_DELETE'),
                    color: 'error',
                    command: () => emit('gear-delete', props.gear),
                },
            ]) as AppMenuItem[]
        "
    />
</template>

<!--
    move-to-gears / move-to-worn icons: the arrow direction follows the trip
    page layout, where the base gears section sits above worn gears
    ("up" = move to base). Update the icons if that order changes.
-->
<script lang="ts" setup>
import { filter as _filter } from 'lodash-es';

const props = defineProps<{
    actions: GearAction[];
    gear: Gear & { quantity?: number };
    hasQuantity?: boolean;
    size?: 'small' | 'large';
}>();

const emit = defineEmits<{
    'gear-edit': [gear: Gear];
    'gear-edit-quantity': [gear: GearWithQuantity];
    'gear-add-to-gears': [gear: Gear];
    'gear-archive': [gear: Gear];
    'gear-unarchive': [gear: Gear];
    'gear-delete': [gear: Gear];
    'gear-remove': [gear: Gear];
    'gear-move-to-gears': [gear: Gear];
    'gear-move-to-worn': [gear: Gear];
}>();
</script>
