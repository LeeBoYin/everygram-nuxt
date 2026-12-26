<!--
    Category field of a form: a list on desktop, a sheet on phones. A new
    category can be created from both.
-->
<template>
    <div ref="root" class="w-full">
        <CategoryInput
            v-if="!isLargeScreen"
            v-model="category"
            :kind="kind"
            :options="options"
            :can-create="!isFull"
            @create="openCreator"
        />
        <USelect
            v-else
            ref="select"
            :model-value="category"
            :items="items"
            value-key="value"
            label-key="label"
            :placeholder="$t('ACTION_SELECT_A_CATEGORY')"
            v-model:open="isListOpen"
            :content="{ onCloseAutoFocus: onListClosed }"
            :ui="{
                viewport: 'divide-y-0',
                // the last group, to create a category, stays in view
                group:
                    'last:not-first:sticky last:not-first:bottom-0 last:not-first:bg-surface-overlay last:not-first:border-t! ' +
                    (hasMore
                        ? 'last:not-first:border-surface-border!'
                        : 'last:not-first:border-transparent!'),
            }"
            class="w-full"
            @focusin="onFocus"
            @update:model-value="category = $event as T"
            @update:open="onListToggle"
        >
            <template #default="{ modelValue }">
                <CategoryLabel
                    v-if="modelValue"
                    :kind="kind"
                    :category="modelValue as T"
                />
                <span v-else class="text-color-lighter">
                    {{ $t('ACTION_SELECT_A_CATEGORY') }}
                </span>
            </template>
            <template #item-label="{ item }">
                <span
                    v-if="item.value === NEW_CATEGORY"
                    class="flex items-center gap-2"
                >
                    <UIcon
                        name="i-material-symbols-light-add-rounded"
                        class="size-6 shrink-0"
                    />
                    {{ item.label }}
                </span>
                <CategoryLabel
                    v-else
                    :kind="kind"
                    :category="item.value as T"
                />
            </template>
        </USelect>
        <!-- the labels of a list only take text -->
        <Teleport v-if="hintTarget" :to="hintTarget">
            <CategoryManageHint @leave="isListOpen = false" />
        </Teleport>
        <CategoryCreator
            v-model:open="isCreating"
            :kind="kind"
            :reference="input"
            :side="isAutosaved ? 'left' : 'bottom'"
            @created="onCreated"
            @back="reopenList"
            @cancel="$emit('finish')"
        />
    </div>
</template>

<script setup lang="ts" generic="T extends GearCategory | ConsumableCategory">
const category = defineModel<T | undefined>({ required: true });
/** The form to create a category is open */
const isCreating = defineModel<boolean>('creating', { default: false });
const props = defineProps<{
    kind: CategoryKind;
    /** Edited on its own: leaving it saves it */
    isAutosaved?: boolean;
    /** Shows the options right away */
    isExpanded?: boolean;
}>();
const emit = defineEmits<{
    /** Something was picked, or the list to pick from was closed */
    finish: [];
}>();

const { isLargeScreen } = useDeviceMeta();
const { t } = useI18n();
const { store } = useCategoryKind(props.kind);
const isFull = computed(() => store.isFull);
const { categoryKeys, getCategoryLabel } =
    props.kind === 'gear' ? useGearCategoryList() : useConsumableCategoryList();

const isListOpen = ref(!!props.isExpanded);
// fields that are edited on their own do this in `useGearAutosave`
const { onFocus, onCloseAutoFocus } = useOpenOnTab(
    isListOpen,
    () => !props.isAutosaved,
);

const options = computed(() =>
    categoryKeys.value.map((id) => ({
        value: id as T,
        label: getCategoryLabel(id),
    })),
);

const root = useTemplateRef<HTMLElement>('root');
const select = useTemplateRef<{ viewportRef?: HTMLElement }>('select');
const hasMore = useHasMoreBelow(() => select.value?.viewportRef);

const hintTarget = shallowRef<HTMLElement | null>();
watch(
    () => select.value?.viewportRef,
    (viewport) => {
        hintTarget.value = viewport?.querySelector<HTMLElement>(
            '[data-slot="label"]',
        );
    },
    { flush: 'post' },
);

// creating a category from the list
const NEW_CATEGORY = 'new';
const getInput = () =>
    root.value?.querySelector<HTMLElement>('[role="combobox"]') ?? undefined;
const input = shallowRef<HTMLElement>();
const openCreator = () => {
    input.value = getInput();
    isCreating.value = true;
};
let isCreatorNext = false;
const onListToggle = (isOpen: boolean) =>
    !isOpen && !isCreatorNext && emit('finish');
const items = computed(() => [
    [
        ...options.value,
        {
            type: 'label' as const,
            value: undefined,
            // filled with `CategoryManageHint`
            label: '',
            // wraps instead of making the list wider
            class: 'w-0 min-w-full p-0 font-normal',
        },
    ],
    ...(!isFull.value
        ? [
              [
                  {
                      value: NEW_CATEGORY,
                      label: t('ACTION_CREATE_CATEGORY'),
                      onSelect: (event: Event) => {
                          event.preventDefault(); // it isn't a category
                          isCreatorNext = true;
                          isListOpen.value = false;
                      },
                  },
              ],
          ]
        : []),
]);
const onListClosed = (event: Event) => {
    if (!isCreatorNext) return onCloseAutoFocus(event);
    isCreatorNext = false;
    event.preventDefault();
    openCreator();
};
const onCreated = (id: string) => {
    category.value = id as T;
    // go on from here with the keyboard. On a phone it would open the list.
    if (isLargeScreen.value) input.value?.focus();
    emit('finish');
};
const reopenList = async () => {
    await nextTick();
    if (isLargeScreen.value) isListOpen.value = true;
    else getInput()?.focus(); // opens it
};
</script>
