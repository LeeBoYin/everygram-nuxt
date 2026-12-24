<template>
    <UModal
        :open="!!category"
        :title="$t('TITLE_DELETE_CATEGORY', { name: shownName })"
        :dismissible="!isDeleting"
        :ui="{ overlay: 'z-60', content: 'z-60 sm:max-w-md' }"
        @update:open="(value: boolean) => !value && $emit('cancel')"
    >
        <template #body>
            <p class="text-base text-color leading-relaxed">
                {{
                    count.total
                        ? $t(texts.deleteMove, {
                              num: count.total,
                              trips: count.trips ?? 0,
                          })
                        : $t(texts.deleteEmpty)
                }}
            </p>
            <div v-if="count.total" class="mt-4">
                <label for="category-move-to" class="inline-block mb-2">
                    {{ $t('LABEL_MOVE_TO') }}
                </label>
                <USelect
                    id="category-move-to"
                    v-model="moveTo"
                    :items="options"
                    :placeholder="$t('ACTION_SELECT_A_CATEGORY')"
                    :color="error ? 'error' : undefined"
                    :highlight="!!error"
                    :ui="{ content: 'z-60' }"
                    class="w-full"
                >
                    <template v-if="moveTo" #leading>
                        <CategoryAvatar
                            v-bind="getAvatar(moveTo)"
                            size="small"
                        />
                    </template>
                    <template #item-leading="{ item }">
                        <CategoryAvatar
                            v-bind="getAvatar(item.value)"
                            size="small"
                        />
                    </template>
                </USelect>
                <small v-if="error" role="alert" class="block mt-1 text-danger">
                    {{ error }}
                </small>
            </div>
        </template>
        <template #footer>
            <div class="flex justify-end gap-2.5 w-full">
                <UButton
                    color="neutral"
                    variant="ghost"
                    :disabled="isDeleting"
                    :label="$t('ACTION_CANCEL')"
                    @click="$emit('cancel')"
                />
                <UButton
                    color="error"
                    variant="outline"
                    :loading="isDeleting"
                    :disabled="!!count.total && !moveTo"
                    :label="$t('ACTION_DELETE')"
                    @click="$emit('confirm')"
                />
            </div>
        </template>
    </UModal>
</template>

<script setup lang="ts">
const props = defineProps<{
    kind: CategoryKind;
    category?: CategoryConfig;
    count: CategoryCount;
    error?: string;
    isDeleting: boolean;
}>();
const moveTo = defineModel<string>('moveTo');
defineEmits<{ cancel: []; confirm: [] }>();

const { store, getAvatar, texts } = useCategoryKind(props.kind);
const { getLabel } = store;

const shownName = ref('');
watch(
    () => props.category,
    (category) => {
        if (category) shownName.value = getLabel(category); // kept while it closes
    },
);
const options = computed(() => {
    // the preselected one first
    const all: { id: string; name?: string }[] = [
        { id: 'others' },
        ...store.categories,
    ];
    return all
        .filter(({ id }) => id !== props.category?.id)
        .map((category) => ({
            value: category.id,
            label: getLabel(category),
        }));
});
</script>
