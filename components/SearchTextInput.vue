<template>
    <UInput
        ref="filterNameInput"
        v-model="value"
        :size="uiSize"
        :placeholder="placeholder || $t('ACTION_SEARCH')"
        icon="i-material-symbols-light-search-rounded"
        class="w-full"
        v-bind="$attrs"
    >
        <template v-if="value" #trailing>
            <UButton
                color="neutral"
                variant="ghost"
                size="xs"
                icon="i-material-symbols-light-close-rounded"
                aria-label="clear"
                @click="onClickClearButton"
            />
        </template>
    </UInput>
</template>

<script setup lang="ts">
defineOptions({
    inheritAttrs: false,
});
const value = defineModel<string>({ required: true });
const props = defineProps<{
    size?: 'small' | 'large';
    placeholder?: string;
}>();

const uiSize = computed(() => {
    if (props.size === 'small') return 'sm';
    if (props.size === 'large') return 'lg';
    return 'md';
});

const filterNameInput = ref<{ inputRef?: HTMLInputElement } | null>(null);
const onClickClearButton = () => {
    value.value = '';
    filterNameInput.value?.inputRef?.focus();
};
</script>
