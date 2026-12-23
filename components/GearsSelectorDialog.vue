<template>
    <div>
        <UModal
            :open="isOpen"
            :title="dialogTitle || $t('ACTION_SELECT_GEARS')"
            :ui="{
                content: 'w-full h-full sm:max-w-[800px]',
                body: 'p-0 sm:p-0 flex-1 overflow-y-auto',
            }"
            @update:open="(value: boolean) => !value && $emit('cancel')"
        >
            <template #body>
                <EmptyState
                    v-if="!categorySortedGears.length"
                    :title="$t('INFO_NO_GEARS_TO_SELECT')"
                    :description="noGearHint"
                    image-src="/image/empty-gear.png"
                >
                    <template v-if="!visibleGears.length" #actions>
                        <NuxtLink to="/gears">
                            <UButton
                                color="neutral"
                                variant="outline"
                                trailing
                                icon="i-material-symbols-light-arrow-forward-rounded"
                                :label="$t('ACTION_CREATE_GEAR_IN_GEARS')"
                            />
                        </NuxtLink>
                    </template>
                </EmptyState>
                <template v-else>
                    <div
                        class="bg-surface-overlay border-b border-surface-border sticky top-0 z-10 px-4 py-3 lg:px-6"
                    >
                        <SearchTextInput v-model="filterValue" />
                    </div>
                    <GearSelectDataTable
                        :show-photo="true"
                        :selectableGears="categorySortedGears"
                        :selectedIndices="selectedIndices"
                        :filters="filters"
                        dataKey="id"
                        :getIsDisabled="getIsDisabled"
                        :getGearHint="getGearHint"
                        @update="
                            (newSelectedIndices) => {
                                selectedIndices = newSelectedIndices;
                            }
                        "
                    />
                </template>
            </template>
            <template v-if="categorySortedGears.length" #footer>
                <div class="flex justify-between items-center gap-4 w-full">
                    <div class="flex-1 text-base tabular-nums">
                        {{
                            $t(
                                'INFO_SELECTED_GEAR_NUM',
                                {
                                    num: selectedIndices.length,
                                },
                                selectedIndices.length,
                            )
                        }}
                        ·
                        <span class="whitespace-nowrap">
                            {{ formatWeight(weightOfSelectedGears) }}
                        </span>
                    </div>
                    <div class="flex flex-row gap-2">
                        <UButton
                            color="secondary"
                            :label="actionLabel || $t('ACTION_ADD')"
                            :disabled="!selectedIndices.length"
                            @click="onSubmit()"
                        />
                    </div>
                </div>
            </template>
        </UModal>
    </div>
</template>

<script setup lang="ts">
import { sortBy as _sortBy, sum as _sum } from 'lodash-es';
import GearSelectDataTable from './GearSelectDataTable.vue';

const props = defineProps<{
    isOpen: boolean;
    categories?: GearCategory[];
    dialogTitle?: string;
    actionLabel?: string;
    noGearHint?: string;
    getIsDisabled?: (gear: Gear) => boolean;
    getGearHint?: (gear: Gear) => string;
}>();
const emit = defineEmits<{
    complete: [selectedGears: TripGear[]];
    cancel: [];
}>();

const { formatWeight } = useLangUtils();
const { categoryKeys } = useGearCategoryList();
const userGearsStore = useUserGearsStore();
const { visibleGears } = storeToRefs(userGearsStore);
const gearsInCategories = computed(() =>
    visibleGears.value.filter(
        (gear) => !props.categories || props.categories.includes(gear.category),
    ),
);
const categorySortedGears = computed<Gear[]>(() =>
    _sortBy(
        gearsInCategories.value,
        (gear) => {
            const index = categoryKeys.value.indexOf(gear.category);
            return index < 0 ? categoryKeys.value.length : index;
        },
        (gear) => -gear.weight,
    ),
);
const selectedIndices = ref<number[]>([]);
const weightOfSelectedGears = computed(() =>
    _sum(
        selectedIndices.value.map(
            (index) => +(categorySortedGears.value[index]?.weight ?? 0) || 0,
        ),
    ),
);
const filterValue = ref<string>('');

watch(
    () => props.isOpen,
    (isOpen) => {
        if (isOpen) {
            selectedIndices.value = [];
            filterValue.value = '';
        }
    },
);

const filters = computed(() => ({
    global: { value: filterValue.value },
}));
const onSubmit = () => {
    emit(
        'complete',
        selectedIndices.value
            .map((index) => categorySortedGears.value[index])
            .filter((gear): gear is Gear => Boolean(gear))
            .map(
                (gear) =>
                    ({
                        id: gear.id,
                        quantity: 1,
                    }) as TripGear,
            ),
    );
};
</script>
