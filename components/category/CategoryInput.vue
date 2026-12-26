<!--
    Category field for phones. It is a text field without a keyboard, so it
    keeps the focus while its options are open in the sheet.
-->
<template>
    <div class="w-full">
        <UInput
            :model-value="category && getCategoryLabel(category)"
            readonly
            inputmode="none"
            role="combobox"
            aria-haspopup="listbox"
            :aria-expanded="isOpen"
            :placeholder="$t('ACTION_SELECT_A_CATEGORY')"
            class="w-full"
            :ui="{
                base: ['cursor-pointer', category ? 'ps-12' : ''],
                trailing: 'pointer-events-none',
            }"
            trailing-icon="i-material-symbols-light-keyboard-arrow-down-rounded"
            @focus="open"
            @click="open"
            @blur="closeOnBlur"
            @keydown.enter.space.prevent="isOpen ? close() : open()"
            @keydown.down.prevent="step(1)"
            @keydown.up.prevent="step(-1)"
            @keydown.esc="closeOnEscape"
        >
            <template v-if="category" #leading>
                <CategoryAvatar v-bind="getAvatar(category)" size="small" />
            </template>
        </UInput>
        <FieldSheet v-if="isOpen" has-buttons>
            <div
                ref="list"
                role="listbox"
                class="min-h-0 overflow-y-auto overscroll-contain flex flex-col gap-0.5 pb-2"
            >
                <button
                    v-for="option in options"
                    :key="option.value"
                    type="button"
                    role="option"
                    tabindex="-1"
                    :aria-selected="option.value === category"
                    :class="[
                        'flex items-center justify-between w-full px-3 py-2 rounded-lg text-left text-base text-color cursor-pointer',
                        option.value === category
                            ? 'bg-eg-brown-100 dark:bg-surface-subtle font-medium'
                            : '',
                    ]"
                    @click="select(option.value)"
                >
                    <CategoryLabel :kind="kind" :category="option.value" />
                    <UIcon
                        v-if="option.value === category"
                        name="i-material-symbols-light-check-rounded"
                        class="size-6 shrink-0 text-eg-brown-600 dark:text-[#c4b299]"
                    />
                </button>
                <div class="px-3 py-2 text-sm text-color-light">
                    {{
                        $t('INFO_MANAGE_CATEGORIES_HINT', {
                            page: $t('PAGE_MENU'),
                        })
                    }}
                </div>
            </div>
            <div
                v-if="canCreate"
                :class="[
                    'field-sheet__action shrink-0 -mx-3 px-3 py-1 border-t',
                    hasMore ? 'border-surface-border' : 'border-transparent',
                ]"
            >
                <button
                    type="button"
                    tabindex="-1"
                    class="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-left text-base text-color cursor-pointer"
                    @click="create"
                >
                    <UIcon
                        name="i-material-symbols-light-add-rounded"
                        class="size-6 shrink-0"
                    />
                    {{ $t('ACTION_CREATE_CATEGORY') }}
                </button>
            </div>
        </FieldSheet>
    </div>
</template>

<script setup lang="ts" generic="T extends GearCategory | ConsumableCategory">
const category = defineModel<T | undefined>({ required: true });
const props = defineProps<{
    kind: CategoryKind;
    options: { value: T; label: string }[];
    /** Ends with "+ New category" */
    canCreate?: boolean;
}>();
const emit = defineEmits<{ create: [] }>();

const { getAvatar } = useCategoryKind(props.kind);
const { getCategoryLabel } =
    props.kind === 'gear' ? useGearCategoryList() : useConsumableCategoryList();
const steps = useFieldSteps();
const { isOpen, open, close, closeOnBlur, closeOnEscape } = useFieldList(
    () => true,
);

const list = useTemplateRef<HTMLElement>('list');
const hasMore = useHasMoreBelow(() => list.value);

const select = (value: T) => {
    category.value = value;
    close();
    steps?.onPicked();
};

const create = () => {
    // or it gets the focus back afterwards, which opens the list again
    (document.activeElement as HTMLElement | null)?.blur();
    close();
    emit('create');
};

const step = (delta: 1 | -1) => {
    const index = props.options.findIndex(
        ({ value }) => value === category.value,
    );
    const next = props.options[index + delta];
    if (next) category.value = next.value;
};
</script>
