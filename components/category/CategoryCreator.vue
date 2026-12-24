<!--
    Creates a category from the category field of a form: next to the field
    on desktop, a sheet on mobile.
-->
<template>
    <UPopover
        v-if="isLargeScreen"
        :open="isCreating"
        :reference="reference"
        :content="{ ...popoverContent, side }"
        :ui="{
            content:
                'w-74 flex flex-col max-h-(--reka-popover-content-available-height)',
        }"
        @update:open="(value: boolean) => !value && leave()"
    >
        <template #content>
            <div class="p-4 pb-3 min-h-0 overflow-y-auto">
                <CategoryForm
                    :kind="kind"
                    v-bind="formProps"
                    compact
                    v-on="formListeners"
                />
            </div>
            <div
                class="shrink-0 flex justify-end gap-2 px-4 py-3 border-t border-surface-border"
            >
                <UButton
                    color="neutral"
                    variant="ghost"
                    :label="$t('ACTION_BACK')"
                    :disabled="isSaving"
                    @click="leave({ isBack: true })"
                />
                <UButton
                    color="secondary"
                    :label="$t('ACTION_ADD_AND_SELECT')"
                    :loading="isSaving"
                    @click="onSave"
                />
            </div>
        </template>
    </UPopover>
    <FormPanel
        v-else
        :open="isCreating"
        is-dialog
        :title="$t('ACTION_CREATE_CATEGORY')"
        @ready="focusName"
        @close="leave()"
    >
        <template #mobile-left>
            <UButton
                color="neutral"
                variant="ghost"
                :label="$t('ACTION_BACK')"
                :disabled="isSaving"
                @click="leave({ isBack: true })"
            />
        </template>
        <template #mobile-right>
            <!-- the text lines up with the fields -->
            <UButton
                color="secondary"
                variant="ghost"
                class="-mr-4 font-semibold"
                :label="$t('ACTION_ADD')"
                :loading="isSaving"
                @click="onSave"
            />
        </template>
        <CategoryForm :kind="kind" v-bind="formProps" v-on="formListeners" />
    </FormPanel>
</template>

<script setup lang="ts">
const open = defineModel<boolean>('open', { required: true });
const props = defineProps<{
    kind: CategoryKind;
    /** The field, to show the form next to it */
    reference?: HTMLElement;
    /** Where it opens on desktop */
    side?: 'bottom' | 'left';
}>();
const emit = defineEmits<{
    created: [id: string];
    /** Return to the list of categories */
    back: [];
    /** Closed without creating one */
    cancel: [];
}>();

const { isLargeScreen } = useDeviceMeta();
const {
    draft,
    isCreating,
    isSaving,
    nameError,
    colorError,
    createdId,
    openCreate,
    close,
    hasChanges,
    pickColor,
    saveAndClose,
} = useCategoryEditor({
    kind: props.kind,
    createdMessage: 'FEEDBACK_CATEGORY_CREATED_AND_SELECTED',
    isInPanel: true,
});
watch(open, (isOpen) => isOpen && openCreate());
watch(isCreating, (isOpen) => {
    open.value = isOpen;
});

const focusName = () =>
    document.getElementById('category-name')?.focus({ preventScroll: true });

const { confirmLeave } = useUnsavedGuard({
    isActive: () => isCreating.value,
    isDirty: () => isCreating.value && hasChanges(),
    onDiscard: close,
});
const leave = ({ isBack = false } = {}) => {
    if (isSaving.value) return;
    confirmLeave(() => {
        close();
        if (isBack) emit('back');
        else emit('cancel');
    });
};
const onSave = async () => {
    await saveAndClose();
    if (nameError.value) focusName();
};
watch(createdId, (id) => id && emit('created', id));

const formProps = computed(() => ({
    draft,
    nameError: nameError.value,
    colorError: colorError.value,
}));
const formListeners = {
    'input-name': () => {
        nameError.value = '';
    },
    'pick-color': pickColor,
    'pick-icon': (icon: string) => {
        draft.icon = icon;
    },
    enter: onSave,
};

const popoverContent = {
    align: 'start' as const,
    sideOffset: 4,
    collisionPadding: 12,
    onOpenAutoFocus: (event: Event) => {
        event.preventDefault();
        focusName();
    },
    onEscapeKeyDown: (event: Event) => {
        event.preventDefault();
        leave({ isBack: true });
    },
    onFocusOutside: (event: Event) => event.preventDefault(),
    // a dialog on top leaves it open
    onPointerDownOutside: (event: Event) => {
        const { originalEvent } = (event as CustomEvent).detail;
        const target = originalEvent.target as HTMLElement;
        if (target.closest('.status-chip, .z-60')) event.preventDefault();
    },
};
</script>
