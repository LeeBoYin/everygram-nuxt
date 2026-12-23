<template>
    <table class="isolate w-full border-collapse">
        <tbody>
            <tr
                v-for="data in sortedConsumables"
                :key="data.id"
                :class="[
                    'border-b border-surface-border last:border-b-0',
                    // the background goes past the row, which stays lined up
                    {
                        'relative cursor-pointer outline-none focus-visible:before:bg-eg-brown-200/45 dark:focus-visible:before:bg-surface-hover before:absolute before:-z-1 before:inset-y-0 before:-inset-x-2 lg:before:-inset-x-3 before:rounded-lg before:transition-colors hover:before:bg-eg-brown-200/45 active:before:bg-eg-brown-200/80 dark:hover:before:bg-surface-hover dark:active:before:bg-surface-subtle':
                            editable,
                    },
                ]"
                :tabindex="editable ? 0 : undefined"
                @click="editable && emit('consumable-edit', data)"
                @keydown.enter.self.prevent="
                    editable && emit('consumable-edit', data)
                "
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
                <td
                    v-if="editable"
                    class="py-3 w-12 text-right px-0 lg:pl-2 cursor-default"
                    @click.stop
                >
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
