<template>
    <table class="w-full border-collapse">
        <tbody>
            <tr
                v-for="data in sortedGears"
                :key="data.id"
                class="border-b border-surface-border last:border-b-0"
            >
                <!-- photo -->
                <td class="py-3 pl-0 pr-2 w-12">
                    <GearPhoto
                        :gear="data"
                        :readonly="!editable"
                        :size="isLargeScreen ? 'sm' : 'xs'"
                        clickable
                    />
                </td>

                <!-- name, brand, description, extra info -->
                <td class="py-3 px-2">
                    <GearNameWithBrand
                        :gear="data"
                        :size="isLargeScreen ? 'lg' : 'md'"
                    >
                        <template v-if="editable" #extra-info>
                            <NotInGearsIcon v-if="data.isForOneTrip" />
                            <ArchivedGearTag
                                v-if="data.isArchived"
                                :gear="data"
                            />
                        </template>
                    </GearNameWithBrand>
                </td>

                <!-- weight & quantity -->
                <td
                    class="py-3 px-2 text-right whitespace-nowrap text-sm lg:text-base"
                >
                    <div class="inline-flex flex-col items-end gap-1 lg:gap-1.5">
                        <GearWeightTag
                            v-if="data.weight"
                            :weight="data.weight"
                            size="sm"
                        />
                        <span v-else class="text-color-lighter">-</span>
                        <div
                            v-if="hasQuantity && (data.quantity ?? 0) > 1"
                            class="text-xs text-color-light tabular-nums"
                        >
                            × {{ data.quantity }}
                        </div>
                    </div>
                </td>

                <!-- actions -->
                <td
                    v-if="editable && actions"
                    class="py-3 w-12 text-right px-0 lg:pl-2"
                >
                    <GearActionsMenuButton
                        :actions="actions"
                        :gear="data"
                        :has-quantity="hasQuantity"
                        @gear-edit="(gear) => emit('gear-edit', gear)"
                        @gear-edit-quantity="
                            (gear) => emit('gear-edit-quantity', gear)
                        "
                        @gear-add-to-gears="
                            (gear) => emit('gear-add-to-gears', gear)
                        "
                        @gear-archive="(gear) => emit('gear-archive', gear)"
                        @gear-delete="(gear) => emit('gear-delete', gear)"
                        @gear-remove="(gear) => emit('gear-remove', gear)"
                        @gear-move-to-gears="
                            (gear) => emit('gear-move-to-gears', gear)
                        "
                        @gear-move-to-worn="
                            (gear) => emit('gear-move-to-worn', gear)
                        "
                    />
                </td>
            </tr>
        </tbody>
    </table>
</template>

<script setup lang="ts">
const props = defineProps<{
    gears?: (Gear & { quantity?: number })[];
    hasQuantity?: boolean;
    actions?: GearAction[];
    editable?: boolean;
}>();

const sortedGears = computed(() =>
    dataUtils.getWeightSortedItems<Gear & { quantity?: number }>(
        props.gears || [],
    ),
);

const emit = defineEmits<{
    'gear-edit': [gear: Gear];
    'gear-edit-quantity': [gear: GearWithQuantity];
    'gear-add-to-gears': [gear: Gear];
    'gear-archive': [gear: Gear];
    'gear-delete': [gear: Gear];
    'gear-remove': [gear: Gear];
    'gear-move-to-gears': [gear: Gear];
    'gear-move-to-worn': [gear: Gear];
}>();

const { formatWeight } = useLangUtils();
const { isLargeScreen } = useDeviceMeta();
</script>
