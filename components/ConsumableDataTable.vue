<template>
    <table class="w-full border-collapse">
        <tbody>
            <tr
                v-for="data in sortedConsumables"
                :key="data.id"
                class="border-b border-surface-border last:border-b-0"
            >
                <!-- name -->
                <td class="py-3 pl-0 pr-2 text-base text-color">
                    {{ data.name }}
                </td>

                <!-- weight -->
                <td
                    :class="[
                        'py-3 pl-2 text-right whitespace-nowrap tabular-nums',
                        editable ? 'pr-2' : 'pr-0',
                    ]"
                >
                    <!-- the tag is the row total, quantity included -->
                    <div class="inline-flex items-center gap-2">
                        <span
                            v-if="data.quantity && data.quantity > 1"
                            class="text-xs text-color-light tabular-nums"
                        >
                            × {{ data.quantity }}
                        </span>
                        <GearWeightTag
                            v-if="data.weight"
                            :weight="dataUtils.getTotalWeight(data)"
                            size="responsive"
                        />
                        <span v-else class="text-color-lighter">-</span>
                    </div>
                </td>

                <!-- actions -->
                <td v-if="editable" class="py-3 w-12 text-right px-0 lg:pl-2">
                    <MoreActionsMenuButton
                        text
                        size="small"
                        :items="[
                            {
                                icon: 'i-material-symbols-light-edit-outline-rounded',
                                label: $t('ACTION_EDIT'),
                                command: () => {
                                    emit('consumable-edit', data);
                                },
                            },
                            {
                                icon: 'i-material-symbols-light-delete-outline-rounded',
                                label: $t('ACTION_DELETE'),
                                color: 'error',
                                command: () => {
                                    emit('consumable-delete', data);
                                },
                            },
                        ]"
                    />
                </td>
            </tr>
        </tbody>
    </table>
</template>

<script setup lang="ts">
const props = defineProps<{
    consumables?: Consumable[];
    editable?: boolean;
}>();

const sortedConsumables = computed(() =>
    dataUtils.getTotalWeightSortedItems<Consumable>(props.consumables || []),
);

const emit = defineEmits<{
    'consumable-edit': [consumable: Consumable];
    'consumable-delete': [consumable: Consumable];
}>();

const { formatWeight } = useLangUtils();
</script>
