<!-- Manages the categories of gears and of consumables, two separate lists -->
<template>
    <SubPageAppHeader>
        <template #navigation>
            <SegmentedSelect
                v-if="!isLargeScreen"
                :model-value="kind"
                :options="mobileKindOptions"
                size="xs"
                :aria-label="$t('PAGE_GEAR_CATEGORIES')"
                @update:model-value="switchKind"
            />
        </template>
        <template #mobile-actions>
            <UButton
                color="secondary"
                size="lg"
                square
                class="rounded-full"
                icon="i-material-symbols-light-add-rounded"
                :aria-label="$t('ACTION_CREATE_CATEGORY')"
                :disabled="!manager?.canCreate"
                @click="manager?.toggleCreate()"
            />
        </template>
    </SubPageAppHeader>
    <div class="max-w-[40rem] mx-auto">
        <div class="hidden lg:block pt-1 pb-4">
            <h1 class="text-2xl font-bold text-color tracking-tight">
                {{ $t('PAGE_GEAR_CATEGORIES') }}
            </h1>
            <div class="flex items-center justify-between gap-3 mt-3">
                <SegmentedSelect
                    :model-value="kind"
                    :options="kindOptions"
                    :aria-label="$t('PAGE_GEAR_CATEGORIES')"
                    @update:model-value="switchKind"
                />
                <div ref="createButton">
                    <UButton
                        color="secondary"
                        size="lg"
                        icon="i-material-symbols-light-add-rounded"
                        :label="$t('ACTION_CREATE_CATEGORY')"
                        :disabled="!manager?.canCreate"
                        @click="manager?.toggleCreate()"
                    />
                </div>
            </div>
        </div>
        <!-- both stay, to finish saving and undo after switching -->
        <CategoryManager
            v-for="option in kindOptions"
            v-show="option.value === kind"
            :key="option.value"
            ref="managers"
            :kind="option.value"
            :create-button="createButton ?? undefined"
        />
    </div>
</template>

<script setup lang="ts">
import type { CategoryManager } from '#components';

definePageMeta({
    middleware: ['auth-guard'],
    layout: 'sub-page',
});

const { t } = useI18n();
const { isLargeScreen } = useDeviceMeta();
const { hideStatus } = useStatusChip();

const kind = ref<CategoryKind>('gear');
const kindOptions = computed<{ value: CategoryKind; label: string }[]>(() => [
    { value: 'gear', label: t('LABEL_GEARS') },
    { value: 'consumable', label: t('LABEL_CONSUMABLES') },
]);
// takes the place of the title
const mobileKindOptions = computed<typeof kindOptions.value>(() => [
    { value: 'gear', label: t('LABEL_GEAR_CATEGORIES_SHORT') },
    { value: 'consumable', label: t('LABEL_CONSUMABLE_CATEGORIES_SHORT') },
]);

const createButton = useTemplateRef<HTMLElement>('createButton');
const managers =
    useTemplateRef<InstanceType<typeof CategoryManager>[]>('managers');
const manager = computed(() =>
    managers.value?.find(({ $props }) => $props.kind === kind.value),
);

const switchKind = (value: CategoryKind) => {
    if (value === kind.value || !manager.value?.leave()) return;
    hideStatus(); // its undo button belongs to the other list
    kind.value = value;
    window.scrollTo({ top: 0 });
};

onMounted(() => {
    analyticsUtils.log(constants.ANALYTICS_EVENTS.VIEW_GEAR_CATEGORIES_PAGE);
});

useHead({
    title: () => t('PAGE_GEAR_CATEGORIES'),
});
</script>
