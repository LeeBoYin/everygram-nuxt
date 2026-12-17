<template>
    <div class="flex flex-col gap-6">
        <Panel>
            <div class="flex flex-col gap-4">
                <h3>
                    {{ title }}
                </h3>
                <slot name="message" />
                <!-- actions -->
                <div class="flex gap-2 justify-between mt-4">
                    <UButton
                        size="sm"
                        variant="ghost"
                        class="rounded-full"
                        :label="$t('ACTION_BACK')"
                        @click="$emit('back')"
                    >
                        <template #leading>
                            <i class="pi pi-arrow-left" />
                        </template>
                    </UButton>
                    <UButton
                        size="sm"
                        class="rounded-full"
                        :label="
                            $t(
                                'ACTION_IMPORT_NUM_GEARS',
                                { num: selectedCount },
                                selectedCount,
                            )
                        "
                        :loading="isImporting"
                        :disabled="
                            isLoading || selectedCount === 0 || isImporting
                        "
                        @click="onImport"
                    >
                        <template #leading>
                            <i class="pi pi-download" />
                        </template>
                    </UButton>
                </div>
            </div>
        </Panel>
        <div class="flex justify-end gap-2">
            <UButton
                size="sm"
                variant="outline"
                class="rounded-full"
                :label="$t('ACTION_SELECT_ALL')"
                @click="selected.fill(true)"
            >
                <template #leading>
                    <i class="pi pi-check" />
                </template>
            </UButton>
            <UButton
                size="sm"
                variant="outline"
                class="rounded-full"
                :label="$t('ACTION_DESELECT_ALL')"
                @click="selected.fill(false)"
            >
                <template #leading>
                    <i class="pi pi-times" />
                </template>
            </UButton>
        </div>
        <GearCardList v-if="isLoading" :gears="fakeGears">
            <template #gear-card>
                <GearCardHorizontalSkeleton />
            </template>
        </GearCardList>
        <GearCardList
            v-else-if="importableGears.length > 0"
            :gears="importableGears"
        >
            <template #gear-card="{ gear, index }">
                <GearCardHorizontalSelectable
                    :gear="gear"
                    :selected="Boolean(selected[index])"
                    @toggle="selected[index] = !selected[index]"
                >
                    <template #info-left>
                        <GearInfos
                            :gear="gear"
                            :infos="['category', 'weight']"
                        />
                    </template>
                    <template #info-right>
                        <GearInfos
                            :gear="gear"
                            :infos="['price']"
                            class="text-color-lighter"
                        />
                    </template>
                </GearCardHorizontalSelectable>
            </template>
        </GearCardList>
        <EmptyState
            v-else
            :title="$t('INFO_NO_GEARS_FROM_LIGHTERPACK')"
            :description="$t('INFO_NO_GEARS_FROM_LIGHTERPACK_DESC')"
            image-src="/image/empty-gear-fade.jpg"
        />
    </div>
</template>

<script lang="ts" setup>
const props = defineProps<{
    title: string;
    isLoading: boolean;
    importableGears: Gear[];
}>();

const emit = defineEmits<{
    back: [];
    complete: [];
}>();

const i18n = useI18n();
const toast = useToast();
const userGearsStore = useUserGearsStore();
const { errorToast } = useErrorToast();

const fakeGears = Array.from({ length: 10 }, () =>
    dataUtils.convertedEditingGearToTempGear({}),
);
const isImporting = ref(false);
const selected = ref<boolean[]>([]);
const selectedCount = computed(() => selected.value.filter(Boolean).length);

// when importableGears changes, we reset the selected array
watch(
    () => props.isLoading,
    (newVal) => {
        if (!newVal) {
            selected.value = Array(props.importableGears.length).fill(true);
        }
    },
    { immediate: true },
);

const onImport = async () => {
    const selectedGears = props.importableGears.filter(
        (_, idx) => selected.value[idx],
    );
    if (selectedGears.length === 0) {
        return;
    }

    try {
        isImporting.value = true;
        await userGearsStore.createGears(selectedGears);
        toast.add({
            color: 'neutral',
            title: i18n.t(
                'FEEDBACK_GEARS_IMPORTED',
                {
                    num: selectedGears.length,
                },
                selectedGears.length,
            ),
            duration: constants.TOAST_TTL,
        });
        emit('complete');
    } catch (error) {
        errorToast('Failed to import gears', error);
    } finally {
        isImporting.value = false;
    }
};
</script>
