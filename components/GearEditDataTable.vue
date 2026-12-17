<template>
    <table class="w-full border-collapse">
        <tbody>
            <tr
                v-for="data in sortedGears"
                :key="data.id"
                class="border-b border-surface-200 dark:border-surface-600 last:border-b-0"
            >
                <!-- photo -->
                <td class="py-3 pl-0 pr-2 w-12">
                    <GearPhotoEditable
                        :gear="data"
                        :size="isLargeScreen ? 'sm' : 'xs'"
                    />
                </td>

                <!-- name -->
                <td
                    class="py-3 px-2 cursor-pointer hover:bg-surface-50 dark:hover:bg-surface-800"
                    @click="startEdit(data, 'name')"
                >
                    <UInput
                        v-if="isEditing(data.id, 'name')"
                        v-model="editName"
                        :minlength="constants.LIMIT.minNameLength"
                        :maxlength="constants.LIMIT.maxNameLength"
                        autofocus
                        class="w-full"
                        @click.stop
                        @blur="commitEdit(data, 'name')"
                        @keydown.enter.prevent="commitEdit(data, 'name')"
                        @keydown.escape.prevent="cancelEdit"
                    />
                    <GearNameWithBrand v-else :gear="data">
                        <template #extra-info>
                            <NotInGearsIcon v-if="data.isForOneTrip" />
                            <ArchivedGearTag
                                v-if="data.isArchived"
                                :gear="data"
                                size="xs"
                            />
                        </template>
                    </GearNameWithBrand>
                </td>

                <!-- weight -->
                <td
                    class="py-3 px-2 text-right whitespace-nowrap w-32 cursor-pointer hover:bg-surface-50 dark:hover:bg-surface-800"
                    @click="startEdit(data, 'weight')"
                >
                    <UFieldGroup
                        v-if="isEditing(data.id, 'weight')"
                        class="w-28 ml-auto"
                        @click.stop
                    >
                        <UInputNumber
                            v-model="editWeight"
                            :increment="false"
                            :decrement="false"
                            :format-options="{
                                maximumFractionDigits:
                                    constants.LIMIT.maxFractionDigits,
                            }"
                            :min="constants.LIMIT.minWeight"
                            :max="constants.LIMIT.maxWeight"
                            autofocus
                            class="w-full"
                            :ui="{ base: 'text-right' }"
                            @blur="commitEdit(data, 'weight')"
                            @keydown.enter.prevent="commitEdit(data, 'weight')"
                            @keydown.escape.prevent="cancelEdit"
                        />
                        <WeightUnitAddon />
                    </UFieldGroup>
                    <span v-else>
                        {{ data.weight ? formatWeight(data.weight) : '-' }}
                    </span>
                </td>
            </tr>
        </tbody>
    </table>
</template>

<script setup lang="ts">
const props = defineProps<{
    gears: Gear[];
}>();

const sortedGears = computed(() =>
    dataUtils.getWeightSortedItems<Gear>(props.gears || []),
);

const emit = defineEmits<{
    'gear-cell-edit-complete': [
        {
            data: Gear;
            newValue: any;
            field: string;
        },
    ];
}>();

const { formatWeight } = useLangUtils();
const { isLargeScreen } = useDeviceMeta();

const editingCell = ref<{ id: string; field: 'name' | 'weight' } | null>(null);
const editName = ref('');
const editWeight = ref<number | undefined>(undefined);

const isEditing = (id: string, field: 'name' | 'weight') =>
    editingCell.value?.id === id && editingCell.value?.field === field;

const startEdit = (data: Gear, field: 'name' | 'weight') => {
    if (isEditing(data.id, field)) return;
    editingCell.value = { id: data.id, field };
    if (field === 'name') {
        editName.value = data.name;
    } else {
        editWeight.value = data.weight;
    }
};

const cancelEdit = () => {
    editingCell.value = null;
};

const commitEdit = (data: Gear, field: 'name' | 'weight') => {
    if (!isEditing(data.id, field)) return;
    const newValue = field === 'name' ? editName.value : editWeight.value;
    editingCell.value = null;
    emit('gear-cell-edit-complete', {
        data,
        newValue,
        field,
    });
};
</script>
