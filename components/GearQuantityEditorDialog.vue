<template>
    <UModal
        :open="isOpen"
        :title="$t('ACTION_EDIT_QUANTITY')"
        :ui="{ content: 'sm:max-w-80 mx-2' }"
        @update:open="(value: boolean) => !value && onCancel()"
    >
        <template v-if="isOpen" #body>
            <FormField :label="$t('LABEL_QUANTITY')" required>
                <UInputNumber
                    v-model="quantity"
                    :min="constants.LIMIT.minQuantity"
                    :max="constants.LIMIT.maxQuantity"
                    class="w-36"
                    :ui="{ base: 'text-right' }"
                    :step="1"
                    autofocus
                    @keypress.enter="onSubmit"
                />
            </FormField>
        </template>
        <template #footer>
            <div class="flex justify-end gap-2 w-full">
                <UButton
                    :label="$t('ACTION_CANCEL')"
                    variant="ghost"
                    color="neutral"
                    class="rounded-full"
                    @click="onCancel"
                />
                <UButton
                    :label="$t('ACTION_SAVE')"
                    class="rounded-full"
                    @click="onSubmit"
                />
            </div>
        </template>
    </UModal>
</template>

<script setup lang="ts">
const {
    isEditingQuantity,
    quantity,
    onCompleteEditQuantity,
    onCancelEditQuantity,
} = useEditQuantity();
const isOpen = computed(() => !!isEditingQuantity.value);
const emit = defineEmits<{
    'complete-edit': [quantity: number];
    cancel: [];
}>();
const onSubmit = () => {
    emit('complete-edit', quantity.value);
    onCompleteEditQuantity();
};
const onCancel = () => {
    emit('cancel');
    onCancelEditQuantity();
};
</script>
