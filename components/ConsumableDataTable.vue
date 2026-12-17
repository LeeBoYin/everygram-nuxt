<template>
    <table class="w-full border-collapse">
        <tbody>
            <tr
                v-for="data in sortedConsumables"
                :key="data.id"
                class="border-b border-surface-200 dark:border-surface-600 last:border-b-0"
            >
                <!-- name -->
                <td class="py-3 px-2">{{ data.name }}</td>

                <!-- weight -->
                <td class="py-3 px-2 text-right whitespace-nowrap">
                    <div class="flex flex-col gap-1 lg:gap-2">
                        <div>
                            {{ data.weight ? formatWeight(data.weight) : '-' }}
                        </div>
                        <div
                            v-if="data.quantity && data.quantity > 1"
                            class="text-color-light"
                        >
                            x {{ data.quantity }}
                        </div>
                    </div>
                </td>

                <!-- actions -->
                <td v-if="editable" class="py-3 w-4 px-0 lg:pl-2">
                    <MoreActionsMenuButton
                        text
                        size="small"
                        :items="[
                            {
                                icon: 'pi pi-pencil',
                                label: $t('ACTION_EDIT'),
                                command: () => {
                                    emit('consumable-edit', data);
                                },
                            },
                            {
                                icon: 'pi pi-times',
                                label: $t('ACTION_DELETE'),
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
