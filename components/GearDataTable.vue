<template>
    <table class="w-full border-collapse">
        <tbody>
            <tr
                v-for="data in sortedGears"
                :key="data.id"
                class="border-b border-surface-border last:border-b-0"
            >
                <!-- photo -->
                <td :class="['py-3 pl-0 pr-2 w-12', rowAlignClass]">
                    <GearPhoto
                        :gear="data"
                        :readonly="!editable"
                        :size="isLargeScreen ? 'sm' : 'xs'"
                        clickable
                    />
                </td>

                <!-- name, brand, description, extra info -->
                <td :class="['py-3 px-2', rowAlignClass]">
                    <GearNameWithBrand
                        :gear="data"
                        :size="isLargeScreen ? 'lg' : 'md'"
                        compact-description
                    >
                        <template v-if="editable" #extra-info>
                            <NotInGearsIcon v-if="data.isForOneTrip" />
                            <ArchivedGearTag
                                v-if="data.isArchived"
                                :gear="data"
                            />
                        </template>
                    </GearNameWithBrand>
                    <!-- weight & quantity (phones) -->
                    <div
                        v-if="hasMenu"
                        class="flex items-center gap-2 mt-1.5 sm:hidden"
                    >
                        <span
                            v-if="hasQuantity && (data.quantity ?? 0) > 1"
                            class="text-xs text-color-light tabular-nums"
                        >
                            × {{ data.quantity }}
                        </span>
                        <GearWeightTag
                            v-if="data.weight"
                            :weight="getRowWeight(data)"
                            size="responsive"
                        />
                        <span v-else class="text-sm text-color-lighter">-</span>
                    </div>
                </td>

                <!-- weight & quantity -->
                <td
                    :class="[
                        'py-3 pl-2 text-right whitespace-nowrap text-sm lg:text-base',
                        hasMenu ? 'pr-2 hidden sm:table-cell' : 'pr-0',
                    ]"
                >
                    <!-- the tag is the row total, quantity included -->
                    <div class="inline-flex items-center gap-2">
                        <span
                            v-if="hasQuantity && (data.quantity ?? 0) > 1"
                            class="text-xs text-color-light tabular-nums"
                        >
                            × {{ data.quantity }}
                        </span>
                        <GearWeightTag
                            v-if="data.weight"
                            :weight="getRowWeight(data)"
                            size="responsive"
                        />
                        <span v-else class="text-color-lighter">-</span>
                    </div>
                </td>

                <!-- actions -->
                <td
                    v-if="hasMenu"
                    class="py-3 w-8 sm:w-12 text-right px-0 lg:pl-2 align-top sm:align-middle"
                >
                    <GearActionsMenuButton
                        :actions="actions ?? []"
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

// Rows with a menu button are too narrow on phones for a weight column.
const hasMenu = computed(() => Boolean(props.editable && props.actions));

// only menu rows stack the weight under the name on phones
const rowAlignClass = computed(() =>
    hasMenu.value ? 'align-top sm:align-middle' : 'align-middle',
);

const getRowWeight = (gear: Gear & { quantity?: number }) =>
    props.hasQuantity ? dataUtils.getTotalWeight(gear) : gear.weight;

const sortedGears = computed(() => {
    const gears: (Gear & { quantity?: number })[] = props.gears || [];
    return props.hasQuantity
        ? dataUtils.getTotalWeightSortedItems(gears)
        : dataUtils.getWeightSortedItems(gears);
});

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
