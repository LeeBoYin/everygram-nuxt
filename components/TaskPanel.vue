<!--
    Creates one or several things on top of the page, or edits one: a dialog on
    desktop, a sheet on mobile. The parent has the fields and saves them.
-->
<template>
    <FormPanel
        :open="open"
        is-dialog
        :title="title"
        @ready="$emit('focusFirst')"
        @close="requestClose"
    >
        <template #status>
            <FormStatus v-if="hasSaveError" type="error">
                {{ $t('ERROR_SAVE_GEAR') }}
            </FormStatus>
            <!-- key: animates again for every saved one -->
            <FormStatus v-else-if="savedCount" :key="savedCount" type="success">
                {{
                    $t('INFO_GEARS_SAVED', {
                        count: savedCount,
                        gearName: lastSavedName,
                    })
                }}
            </FormStatus>
        </template>

        <template #mobile-left>
            <UButton
                color="neutral"
                variant="ghost"
                :label="cancelLabel"
                :disabled="isSaving"
                @click="requestClose"
            />
        </template>
        <!-- mousedown.prevent: tapping these must not close the keyboard -->
        <template #mobile-right>
            <!-- the text lines up with the fields -->
            <UButton
                v-if="isSingle"
                color="secondary"
                variant="ghost"
                class="-mr-4 font-semibold"
                :label="saveLabel"
                :loading="!!savingMode"
                :disabled="isSaving"
                @mousedown.prevent
                @click="saveAndClose"
            />
            <!-- asks which way, right where it was tapped -->
            <UPopover
                v-else
                :open="isMenuOpen"
                :content="menuContent"
                @update:open="onMenuToggle"
            >
                <UButton
                    color="secondary"
                    variant="ghost"
                    class="-mr-4 font-semibold"
                    :label="$t('ACTION_SAVE')"
                    :loading="!!savingMode"
                    :disabled="isSaving"
                    @mousedown.prevent
                />
                <template #content>
                    <div class="flex flex-col p-1 min-w-48">
                        <UButton
                            color="neutral"
                            variant="ghost"
                            size="lg"
                            :label="$t('ACTION_SAVE_AND_CLOSE')"
                            @mousedown.prevent
                            @click="onMenuSelect(saveAndClose)"
                        />
                        <UButton
                            color="neutral"
                            variant="ghost"
                            size="lg"
                            :label="$t('ACTION_SAVE_AND_CREATE_NEXT')"
                            @mousedown.prevent
                            @click="onMenuSelect(saveAndCreateNext)"
                        />
                    </div>
                </template>
            </UPopover>
        </template>

        <!-- Fields stay enabled while saving, as disabling them closes the
             keyboard. New input is ignored instead. -->
        <div
            :class="{ 'pointer-events-none': isSaving }"
            :aria-busy="isSaving"
            @beforeinput.capture="isSaving && $event.preventDefault()"
        >
            <slot :save="saveAndClose" />
        </div>

        <template #footer>
            <UButton
                color="neutral"
                variant="ghost"
                :label="cancelLabel"
                :disabled="isSaving"
                class="mr-auto -ml-3.5"
                @click="requestClose"
            />
            <UButton
                v-if="!isSingle"
                color="neutral"
                variant="outline"
                :label="$t('ACTION_SAVE_AND_CREATE_NEXT')"
                :loading="savingMode === 'next'"
                :disabled="isSaving"
                @click="saveAndCreateNext"
            />
            <UButton
                color="secondary"
                :label="saveLabel"
                :loading="savingMode === 'close'"
                :disabled="isSaving"
                @click="saveAndClose"
            />
        </template>
    </FormPanel>
</template>

<script setup lang="ts">
const props = defineProps<{
    open: boolean;
    title: string;
    isDirty: boolean;
    /** Changes something: there is no next one */
    isEditing?: boolean;
    /** Creates only one: closes after saving, without asking which way */
    isCreatingOne?: boolean;
    /**
     * Saves the fields and empties them for the next one. Returns the name of
     * what was saved, or nothing when a field is invalid.
     */
    submit: () => Promise<string | undefined>;
    /** Shows what is wrong with the fields. Returns whether they can be saved. */
    validate: () => Promise<boolean>;
}>();
const emit = defineEmits<{
    close: [];
    discard: [];
    /** Move the focus to the first field right away */
    focusFirst: [];
}>();

const { t } = useI18n();
const { showStatus } = useStatusChip();
const { offlinePhotoToast } = useAppToast();

const isSingle = computed(() => props.isEditing || props.isCreatingOne);
const saveLabel = computed(() =>
    t(props.isCreatingOne ? 'ACTION_CREATE' : 'ACTION_SAVE'),
);

const savingMode = ref<'close' | 'next' | null>(null);
const isSaving = computed(() => !!savingMode.value);
const hasSaveError = ref(false);
const savedCount = ref(0);
const lastSavedName = ref('');
const cancelLabel = computed(() =>
    t(savedCount.value ? 'ACTION_CLOSE' : 'ACTION_CANCEL'),
);

watch(
    () => props.open,
    (open) => {
        if (!open) return;
        hasSaveError.value = false;
        isMenuOpen.value = false;
        savedCount.value = 0;
        lastSavedName.value = '';
    },
);

const { confirmLeave } = useUnsavedGuard({
    isActive: () => props.open,
    isDirty: () => props.open && (isSaving.value || props.isDirty),
    onDiscard: () => emit('discard'),
});
const requestClose = () => {
    if (!isSaving.value) confirmLeave(() => emit('close'));
};
// it has no URL: going to another page closes it
const stopWatchingRoute = useRouter().afterEach((to, from, failure) => {
    // a failure: the user stays, e.g. to keep unsaved content
    if (!failure && to.fullPath !== from.fullPath) emit('close');
});
onBeforeUnmount(() => {
    stopWatchingRoute();
    emit('close');
});

const save = async (mode: 'close' | 'next') => {
    if (isSaving.value) return undefined;
    savingMode.value = mode;
    hasSaveError.value = false;
    try {
        return await props.submit();
    } catch (error) {
        console.error('Failed to save', error);
        if (error instanceof OfflinePhotoError) offlinePhotoToast();
        else hasSaveError.value = true;
        return undefined;
    } finally {
        savingMode.value = null;
    }
};

const isMenuOpen = ref(false);
// the focus stays in the field, and so does the keyboard
const menuContent = {
    align: 'end' as const,
    onOpenAutoFocus: (event: Event) => event.preventDefault(),
    onCloseAutoFocus: (event: Event) => event.preventDefault(),
};
const onMenuToggle = async (open: boolean) => {
    isMenuOpen.value = open && !isSaving.value && (await props.validate());
};
const onMenuSelect = (action: () => void) => {
    isMenuOpen.value = false;
    action();
};

const saveAndCreateNext = async () => {
    // Moving the focus right away keeps the keyboard open (iOS only allows it
    // inside the tap), and commits what was typed in a number field.
    emit('focusFirst');
    const name = await save('next');
    if (name === undefined) return;
    savedCount.value++;
    lastSavedName.value = name;
};

const saveAndClose = async () => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    const name = await save('close');
    if (name === undefined) return;
    showStatus(
        props.isEditing
            ? t('FEEDBACK_SAVED')
            : t('FEEDBACK_GEAR_CREATED', { gearName: name }),
    );
    emit('close');
};
</script>
