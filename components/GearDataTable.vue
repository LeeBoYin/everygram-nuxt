<template>
    <table class="isolate w-full border-collapse">
        <tbody>
            <tr
                v-for="data in sortedGears"
                :key="data.id"
                :class="[
                    'border-b border-surface-border',
                    // on phones the last row of a menu list keeps its line
                    hasMenu ? 'sm:last:border-b-0' : 'last:border-b-0',
                    // the background goes past the row, which stays lined up
                    {
                        'group relative cursor-pointer scroll-mt-50 scroll-mb-8 outline-none focus-visible:before:bg-eg-brown-200/45 dark:focus-visible:before:bg-surface-hover before:absolute before:-z-1 before:inset-y-0 before:-inset-x-2 lg:before:-inset-x-3 before:rounded-lg before:transition-colors hover:before:bg-eg-brown-200/45 active:before:bg-eg-brown-200/80 dark:hover:before:bg-surface-hover dark:active:before:bg-surface-subtle':
                            editable,
                    },
                ]"
                :tabindex="editable ? 0 : undefined"
                :data-gear-id="editable ? data.id : undefined"
                :aria-current="
                    editable && data.id === activeGearId ? 'true' : undefined
                "
                @click="editable && emit('gear-click', data)"
                @keydown.enter.self="editable && emit('gear-click', data)"
            >
                <!-- photo -->
                <td :class="['py-3 pl-0 pr-2 w-12', rowAlignClass]">
                    <GearPhoto
                        :gear="data"
                        :readonly="!editable"
                        :class="
                            data.id === activeGearId &&
                            'border-primary! ring-3 ring-primary/12'
                        "
                        :size="isLargeScreen ? 'sm' : 'xs'"
                        :clickable="!editable"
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
                            :weight="getRowWeight(data) || 0"
                            size="responsive"
                        />
                        <div
                            class="ml-auto -my-1.5 -mr-2 cursor-default"
                            @click.stop
                            @keydown.enter.stop
                        >
                            <GearActionsMenuButton
                                :actions="actions ?? []"
                                :gear="data"
                                @gear-edit="(gear) => emit('gear-edit', gear)"
                                @gear-add-to-gears="
                                    (gear) => emit('gear-add-to-gears', gear)
                                "
                                @gear-archive="
                                    (gear) => emit('gear-archive', gear)
                                "
                                @gear-delete="
                                    (gear) => emit('gear-delete', gear)
                                "
                                @gear-remove="
                                    (gear) => emit('gear-remove', gear)
                                "
                                @gear-move-to-gears="
                                    (gear) => emit('gear-move-to-gears', gear)
                                "
                                @gear-move-to-worn="
                                    (gear) => emit('gear-move-to-worn', gear)
                                "
                            />
                        </div>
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
                            :weight="getRowWeight(data) || 0"
                            size="responsive"
                        />
                    </div>
                </td>

                <!-- actions -->
                <td
                    v-if="hasMenu"
                    class="hidden sm:table-cell py-3 sm:w-12 text-right px-0 lg:pl-2 align-middle cursor-default"
                    @click.stop
                >
                    <GearActionsMenuButton
                        :actions="actions ?? []"
                        :gear="data"
                        @gear-edit="(gear) => emit('gear-edit', gear)"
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
    /** The gear that is open in the panel */
    activeGearId?: string;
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
    /** Only when `editable`: elsewhere a photo opens the gear card */
    'gear-click': [gear: Gear];
    'gear-edit': [gear: Gear];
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
