<!--
    The list of the gear or the consumable categories of the user: sorts, edits,
    creates and deletes them. The page has the button to create one.
-->
<template>
    <div>
        <PageLoading v-if="isLoading" />
        <template v-else>
            <p v-if="isFull" class="px-1 pb-3 text-sm text-color-light">
                {{ $t('INFO_CATEGORY_LIMIT', { num: CATEGORY_LIMIT }) }}
            </p>
            <ul
                v-if="categories.length"
                ref="listRef"
                class="rounded-xl border border-surface-border bg-surface-card"
            >
                <li
                    v-for="(category, index) in categories"
                    :id="`category-${category.id}`"
                    :key="category.id"
                    :style="getRowStyle(index)"
                    :class="[
                        'relative flex items-center h-14 border-surface-border transition-colors first:rounded-t-xl last:rounded-b-xl [&:not(:last-child)]:border-b',
                        { 'z-10 shadow-lg rounded-xl': dragFrom === index },
                        editingId === category.id
                            ? 'bg-surface-subtle'
                            : 'bg-surface-card hover:bg-surface-hover',
                    ]"
                >
                    <button
                        type="button"
                        class="shrink-0 w-11 h-full grid place-items-center rounded-lg text-color-lightest hover:text-color-light cursor-grab active:cursor-grabbing touch-pan-y select-none [-webkit-touch-callout:none] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-secondary"
                        :aria-label="
                            $t('LABEL_SORT_CATEGORY', {
                                name: getLabel(category),
                            })
                        "
                        @pointerdown="onPointerdown($event, index)"
                        @touchmove="onTouchmove"
                        @keydown="onKeydown($event, index)"
                        @contextmenu.prevent
                    >
                        <UIcon
                            name="i-material-symbols-light-drag-indicator"
                            class="size-6"
                        />
                    </button>
                    <UPopover
                        :open="isLargeScreen && editingId === category.id"
                        :content="{
                            ...popoverContent,
                            side: 'right',
                            align: 'start',
                            sideOffset: editPanelOffset,
                        }"
                        :ui="{ content: 'w-74' }"
                        @update:open="
                            (value: boolean) =>
                                value ? onEdit(category.id) : leave()
                        "
                    >
                        <button
                            type="button"
                            class="flex-1 min-w-0 h-full flex items-center gap-3 pr-3 lg:pr-4 rounded-lg text-left cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-secondary"
                        >
                            <CategoryAvatar
                                v-bind="getAvatar(category.id)"
                                size="medium"
                            />
                            <span
                                class="flex-1 min-w-0 truncate font-medium text-color"
                            >
                                {{ getLabel(category) }}
                            </span>
                            <span
                                class="shrink-0 text-sm text-color-lighter tabular-nums"
                            >
                                {{
                                    $t(texts.num, {
                                        num: counts[category.id]?.total ?? 0,
                                    })
                                }}
                            </span>
                            <UIcon
                                name="i-material-symbols-light-chevron-right-rounded"
                                class="lg:hidden size-6 -ml-2 shrink-0 text-color-lighter"
                            />
                        </button>
                        <template #content>
                            <div class="p-4 pb-3">
                                <CategoryForm
                                    :kind="kind"
                                    v-bind="formProps"
                                    compact
                                    v-on="formListeners"
                                />
                            </div>
                            <div class="p-1.5 border-t border-surface-border">
                                <!-- mousedown.prevent: doesn't save the name first -->
                                <UButton
                                    color="error"
                                    variant="ghost"
                                    icon="i-material-symbols-light-delete-outline-rounded"
                                    :label="$t('ACTION_DELETE_CATEGORY')"
                                    @mousedown.prevent
                                    @click="askDelete"
                                />
                            </div>
                        </template>
                    </UPopover>
                </li>
            </ul>
        </template>

        <UPopover
            v-if="isLargeScreen"
            :open="isCreating"
            :reference="createButton"
            :content="{ ...popoverContent, side: 'bottom', align: 'end' }"
            :ui="{ content: 'w-74' }"
            @update:open="(value: boolean) => !value && leave()"
        >
            <template #content>
                <div class="p-4 pb-3">
                    <CategoryForm
                        :kind="kind"
                        v-bind="formProps"
                        compact
                        v-on="formListeners"
                    />
                </div>
                <div
                    class="flex justify-end gap-2 px-4 py-3 border-t border-surface-border"
                >
                    <UButton
                        color="neutral"
                        variant="ghost"
                        :label="$t('ACTION_CANCEL')"
                        :disabled="isSaving"
                        @click="leave"
                    />
                    <UButton
                        color="secondary"
                        :label="$t('ACTION_ADD')"
                        :loading="isSaving"
                        @click="onSave"
                    />
                </div>
            </template>
        </UPopover>

        <FormPanel
            v-if="!isLargeScreen"
            :open="isOpen"
            is-dialog
            :title="
                $t(
                    isShownAsNew
                        ? 'ACTION_CREATE_CATEGORY'
                        : 'ACTION_EDIT_CATEGORY',
                )
            "
            @ready="isCreating && focusName()"
            @close="leave"
        >
            <template #mobile-left>
                <UButton
                    color="neutral"
                    variant="ghost"
                    :label="$t('ACTION_CANCEL')"
                    :disabled="isSaving"
                    @click="leave"
                />
            </template>
            <template #mobile-right>
                <!-- the text lines up with the fields -->
                <UButton
                    color="secondary"
                    variant="ghost"
                    class="-mr-4 font-semibold"
                    :label="$t(isShownAsNew ? 'ACTION_ADD' : 'ACTION_SAVE')"
                    :loading="isSaving"
                    :disabled="!isCreating && !hasChanges()"
                    @click="onSave"
                />
            </template>
            <CategoryForm
                :kind="kind"
                v-bind="formProps"
                v-on="formListeners"
            />
            <UButton
                v-if="!isShownAsNew"
                color="error"
                variant="ghost"
                class="mt-4 -ml-2.5"
                icon="i-material-symbols-light-delete-outline-rounded"
                :label="$t('ACTION_DELETE_CATEGORY')"
                :disabled="isSaving"
                @click="askDelete"
            />
        </FormPanel>
        <CategoryDeleteDialog
            :kind="kind"
            v-model:move-to="moveTo"
            :category="deleting"
            :count="deletingCount"
            :error="moveToError"
            :is-deleting="isDeleting"
            @cancel="cancelDelete"
            @confirm="confirmDelete"
        />
        <CategoryConflictDialog
            :conflicts="conflict?.conflicts"
            :default-name="conflict?.defaultName ?? ''"
            @choose="conflict?.choose($event)"
        />
    </div>
</template>

<script setup lang="ts">
import { CATEGORY_LIMIT } from '~/utils/constants/gear-categories';

const props = defineProps<{
    kind: CategoryKind;
    /** On desktop the form of a new category opens next to it */
    createButton?: HTMLElement;
}>();

const { isLargeScreen } = useDeviceMeta();
const { store, getAvatar, texts } = useCategoryKind(props.kind);
const { categories, counts, isFull, isFetchingCategories } = storeToRefs(store);
const { getLabel } = store;
const { isFetchingGears } = storeToRefs(useUserGearsStore());
const { isFetchingTrips } = storeToRefs(useUserTripsStore());
const isLoading = computed(
    () =>
        isFetchingCategories.value ||
        (props.kind === 'gear' ? isFetchingGears.value : isFetchingTrips.value),
);
const canCreate = computed(() => !isLoading.value && !isFull.value);

const {
    draft,
    isCreating,
    editingId,
    isOpen,
    isSaving,
    nameError,
    colorError,
    createdId,
    openCreate,
    openEdit,
    close,
    hasChanges,
    pickColor,
    dropTakenColor,
    saveEdit,
    saveAndClose,
    reorder,
    conflict,
    deleting,
    deletingCount,
    isDeleting,
    moveTo,
    moveToError,
    askDelete,
    cancelDelete,
    confirmDelete,
} = useCategoryEditor({ kind: props.kind });

const focusName = ({ isSelected = false } = {}) => {
    const input = document.getElementById(
        'category-name',
    ) as HTMLInputElement | null;
    input?.focus({ preventScroll: true });
    if (isSelected) input?.select();
};

const { confirmLeave } = useUnsavedGuard({
    isActive: () => isOpen.value,
    isDirty: hasChanges,
    onDiscard: close,
    // on desktop changes are saved right away
    beforeCheck: async () => {
        if (isLargeScreen.value && editingId.value) saveEdit();
    },
});

/** Returns whether the form is closed now. */
const leave = () => {
    if (isSaving.value) return false;
    if (isLargeScreen.value && editingId.value) {
        dropTakenColor();
        if (saveEdit() === false) {
            focusName();
            return false;
        }
        close();
    } else if (hasChanges()) confirmLeave(close);
    else close();
    return !isOpen.value;
};
const { hideStatus } = useStatusChip();
const openForm = (open: () => void) => {
    if (isOpen.value && !leave()) return;
    if (!isLargeScreen.value) hideStatus(); // would cover the title
    open();
};
const onCreate = () => openForm(openCreate);
const onEdit = (id: string) => openForm(() => openEdit(id));
const onSave = async () => {
    await saveAndClose();
    if (nameError.value) focusName();
};

const saveOnDesktop = () => {
    if (!isLargeScreen.value || !editingId.value) return;
    if (saveEdit() === false && nameError.value) focusName();
};
const formProps = computed(() => ({
    draft,
    categoryId: editingId.value,
    nameError: nameError.value,
    colorError: colorError.value,
}));
const formListeners = {
    'input-name': () => {
        nameError.value = '';
    },
    'blur-name': () => {
        if (isLargeScreen.value && editingId.value) saveEdit();
    },
    'pick-color': (color: string) => {
        pickColor(color);
        saveOnDesktop();
    },
    'pick-icon': (icon: string) => {
        draft.icon = icon;
        saveOnDesktop();
    },
    enter: () => (isLargeScreen.value && editingId.value ? leave() : onSave()),
};

const popoverContent = {
    sideOffset: 8,
    collisionPadding: 12,
    onOpenAutoFocus: (event: Event) => {
        event.preventDefault();
        focusName({ isSelected: true });
    },
    // the focus moves on to the category which is opened next
    onCloseAutoFocus: (event: Event) => {
        if (isOpen.value) event.preventDefault();
    },
    onFocusOutside: (event: Event) => event.preventDefault(),
    // undoing, or a dialog on top, leaves it open
    onPointerDownOutside: (event: Event) => {
        const { originalEvent } = (event as CustomEvent).detail;
        const target = originalEvent.target as HTMLElement;
        if (
            target.closest('.status-chip, .z-60') ||
            // clicking it closes the form
            (isCreating.value && props.createButton?.contains(target))
        ) {
            event.preventDefault();
        }
    },
};

// next to the list, or over its right end where the window has no room for it
const EDIT_PANEL_WIDTH = 296; // w-74
const editPanelOffset = ref(popoverContent.sideOffset);
watch(editingId, (id) => {
    const list = listRef.value;
    if (!id || !list) return;
    const room =
        document.documentElement.clientWidth -
        list.getBoundingClientRect().right;
    editPanelOffset.value = Math.min(
        popoverContent.sideOffset,
        Math.floor(room) - EDIT_PANEL_WIDTH - popoverContent.collisionPadding,
    );
});

// the title stays while the form closes
const isShownAsNew = ref(false);
watch(isOpen, (isNowOpen) => {
    if (isNowOpen) isShownAsNew.value = isCreating.value;
});

watch(createdId, async (id) => {
    if (!id) return;
    await nextTick();
    document
        .getElementById(`category-${id}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
});

const listRef = ref<HTMLElement | null>(null);
const {
    from: dragFrom,
    onPointerdown,
    onTouchmove,
    onKeydown,
    getRowStyle,
} = useDragSort({
    listRef,
    onSort: (from, to) => {
        const ids = categories.value.map(({ id }) => id);
        ids.splice(to, 0, ...ids.splice(from, 1));
        reorder(ids);
    },
});

defineExpose({
    canCreate,
    /** Opens the form of a new category, or closes it */
    toggleCreate: () => (isCreating.value ? leave() : onCreate()),
    /** Returns whether no form is open now */
    leave: () => !isOpen.value || leave(),
});
</script>
