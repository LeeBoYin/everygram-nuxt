<template>
    <table class="w-full border-collapse">
        <tbody>
            <tr
                v-for="data in sortedConsumables"
                :key="data.id"
                class="border-b border-surface-border last:border-b-0"
            >
                <!-- name -->
                <td class="py-3 px-2 text-base text-color">{{ data.name }}</td>

                <!-- weight -->
                <td class="py-3 px-2 text-right whitespace-nowrap tabular-nums">
                    <div class="flex flex-col gap-1 lg:gap-1.5">
                        <div class="text-sm font-medium text-color">
                            {{ data.weight ? formatWeight(data.weight) : '-' }}
                        </div>
                        <div
                            v-if="data.quantity && data.quantity > 1"
                            class="text-sm text-color-light"
                        >
                            × {{ data.quantity }}
                        </div>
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
    dataUtils.getWeightSortedItems<Consumable>(props.consumables || []),
);

const emit = defineEmits<{
    'consumable-edit': [consumable: Consumable];
    'consumable-delete': [consumable: Consumable];
}>();

const { formatWeight } = useLangUtils();
</script>
