import { pick as _pick } from 'lodash-es';
import type {
    GearChanges,
    GearForm,
    GearFormField,
    ShownGear,
} from './use-gear-form';

type Field = Exclude<GearFormField, 'photo'>;

const getDataKeys = (field: Field) =>
    field === 'price' ? (['price', 'currency'] as const) : ([field] as const);

// Their list or calendar takes the focus when it opens, and closes without it
const POPUP_FIELDS: Field[] = ['category', 'acquiredDate', 'archiveReason'];

/**
 * Edits single fields of a gear in place, on desktop: a clicked field becomes
 * an input, and leaving it saves it. A field that is invalid or couldn't be
 * saved stays open with what was typed.
 */
export default function useGearAutosave({
    gear,
    form,
    formRef,
    getFields,
    focusField,
    saveGear,
}: {
    gear: Ref<ShownGear | undefined>;
    form: GearForm;
    formRef: Ref<HTMLElement | null>;
    /** In display order, to go through them with Tab */
    getFields: () => Field[];
    focusField: (field: Field) => void;
    saveGear: (gear: Gear, data: GearChanges) => Promise<unknown>;
}) {
    const { t } = useI18n();
    const { gearId } = useGearPanel();
    const { gearMap } = storeToRefs(useUserGearsStore());
    const { showStatus, hideStatus } = useStatusChip();
    const { errorToast } = useErrorToast();

    const openFields = ref<Field[]>([]);
    const failedFields = ref<Field[]>([]);
    /** Shows its list of options or its calendar right away */
    const expandedField = ref<Field>();
    // to compare with, as JSON
    const initialValues = new Map<Field, string>();

    // shown before they are saved, so a left field doesn't jump back
    const saving = shallowRef<{ gearId: string; data: GearChanges }[]>([]);
    const shownGear = computed<ShownGear | undefined>(() => {
        if (!gear.value) return undefined;
        const { id } = gear.value;
        return saving.value
            .filter(({ gearId }) => gearId === id)
            .reduce((result, { data }) => {
                return { ...result, ...data } as ShownGear;
            }, gear.value);
    });

    const isOpen = (field: Field) => openFields.value.includes(field);
    const getState = (field: Field) => form.getFieldState(field);
    const isChanged = (field: Field) =>
        JSON.stringify(getState(field)) !== initialValues.get(field);

    const resetField = (field: Field, values: ShownGear) => {
        form.resetField(field, values);
        initialValues.set(field, JSON.stringify(getState(field)));
    };

    const getValueElement = (field: Field) =>
        formRef.value?.querySelector<HTMLElement>(`[data-value="${field}"]`);
    const blurField = async () => {
        const focused = document.activeElement as HTMLElement | null;
        // number fields only pass on what was typed when they lose the focus
        if (formRef.value?.contains(focused)) focused?.blur();
        await nextTick();
    };

    const openField = async (
        field: Field,
        { isExpanded = false }: { isExpanded?: boolean } = {},
    ) => {
        if (!shownGear.value) return;
        lastLeftField = undefined;
        if (!isOpen(field)) {
            resetField(field, shownGear.value);
            expandedField.value = isExpanded ? field : undefined;
            openFields.value = [...openFields.value, field];
            await nextTick();
            if (isExpanded && POPUP_FIELDS.includes(field)) return;
        }
        focusField(field);
        const input = document.activeElement;
        if (
            (input instanceof HTMLInputElement ||
                input instanceof HTMLTextAreaElement) &&
            // the date field is a button
            input.selectionStart !== null
        ) {
            input.setSelectionRange(input.value.length, input.value.length);
        }
    };

    // one after another, as all of them write to the same documents
    let queue: Promise<unknown> = Promise.resolve();
    const save = async (savedGear: Gear, data: GearChanges) => {
        const entry = { gearId: savedGear.id, data };
        saving.value = [...saving.value, entry];
        const previous = gearMap.value[savedGear.id];
        const update = queue.then(() => saveGear(savedGear, data));
        queue = update.catch(() => {});
        const finish = () => {
            saving.value = saving.value.filter((other) => other !== entry);
        };
        try {
            await update;
        } catch (error) {
            console.error('Failed to update gear', error);
            finish();
            return false;
        }
        // the saved gear arrives a moment later
        if (gearMap.value[savedGear.id] !== previous) {
            finish();
        } else {
            const done = () => {
                stop();
                clearTimeout(timer);
                finish();
            };
            const timer = setTimeout(done, 1000);
            const stop = watch(() => gearMap.value[savedGear.id], done);
        }
        return true;
    };

    // `gear` is kept while the panel closes
    const isShown = (id: string) => gearId.value === id;
    const undo = async (savedGear: Gear, field: Field, data: GearChanges) => {
        const saved = save(savedGear, data);
        if (isShown(savedGear.id) && isOpen(field)) {
            resetField(field, shownGear.value!);
        }
        if (!(await saved)) errorToast(t('ERROR_SAVE_GEAR'));
        else if (isShown(savedGear.id)) {
            showStatus(t('FEEDBACK_UNDONE'), { isInPanel: true });
        }
    };
    const getFormData = (keys: ReturnType<typeof getDataKeys>) =>
        _pick<GearChanges>(
            { ...form.toGearData(), quantity: form.getQuantity() },
            keys,
        ) as GearChanges;
    let lastSaveId = 0;
    const saveField = async (field: Field) => {
        const saveId = ++lastSaveId;
        hideStatus(); // its undo button belongs to the previous change
        const savedGear = shownGear.value!;
        const { id } = savedGear;
        const keys = getDataKeys(field);
        const draft = getState(field);
        const previousData = Object.fromEntries(
            keys.map((key) => [key, savedGear[key]]),
        ) as GearChanges;

        if (await save(savedGear, getFormData(keys))) {
            // only the last of several quick changes can be undone
            if (!isShown(id) || saveId !== lastSaveId) return;
            showStatus(t('FEEDBACK_SAVED'), {
                undo: () => undo(savedGear, field, previousData),
                isInPanel: true,
            });
        } else if (!isShown(id)) {
            // another gear is open by now
            errorToast(`${savedGear.name}: ${t('ERROR_SAVE_GEAR')}`);
        } else {
            if (!isOpen(field)) {
                resetField(field, shownGear.value!);
                Object.assign(form.state, draft);
                openFields.value = [...openFields.value, field];
            }
            failedFields.value = [...failedFields.value, field];
        }
    };

    /** Saves and closes a field. Returns whether it could be closed. */
    const leaveField = (field: Field) => {
        if (!isOpen(field) || !gear.value) return true;
        if (isChanged(field)) {
            if (!form.validateField(field)) return false;
            saveField(field);
        }
        openFields.value = openFields.value.filter((name) => name !== field);
        onInput(field);
        return true;
    };
    const onInput = (field: Field) => {
        failedFields.value = failedFields.value.filter(
            (name) => name !== field,
        );
    };

    // Tab goes on to the next field after one was finished with the keyboard
    let lastLeftField: Field | undefined;
    /** Leaves a field without going to another one. */
    const finishField = async (field: Field) => {
        await blurField();
        if (!leaveField(field)) {
            focusField(field);
            return;
        }
        await nextTick();
        const focused = document.activeElement;
        if (
            !focused ||
            focused === document.body ||
            focused.closest(POPUP_SELECTOR)
        ) {
            getValueElement(field)?.focus({ preventScroll: true });
            lastLeftField = field;
        }
    };

    /** Saves what is valid. The rest stays open. */
    const flush = async () => {
        await blurField();
        openFields.value
            .filter((field) => !failedFields.value.includes(field))
            .forEach(leaveField);
    };
    const discard = () => {
        openFields.value = [];
        failedFields.value = [];
        lastLeftField = undefined;
    };

    const getField = (target: EventTarget | null) => {
        const element = (target as HTMLElement | null)?.closest<HTMLElement>(
            '[data-field], [data-value]',
        );
        return (element?.dataset.field ?? element?.dataset.value) as
            Field | undefined;
    };
    const POPUP_SELECTOR =
        '[data-reka-popper-content-wrapper], [role="listbox"]';
    /** Shows a form of its own, to create a category */
    const isFormOpenFor = (field: Field) =>
        !!formRef.value?.querySelector(
            `[data-field="${field}"][data-popup-open]`,
        );
    const listeners = {
        input: (event: Event) => {
            const field = getField(event.target);
            if (field) onInput(field);
        },
        focusout: (event: FocusEvent) => {
            const field = getField(event.target);
            if (!field || !isOpen(field)) return;
            // not when only the window loses the focus, or it goes to the
            // options of the field
            setTimeout(() => {
                const focused = document.activeElement;
                const element = formRef.value?.querySelector(
                    `[data-field="${field}"]`,
                );
                const isInOwnPopup =
                    !!focused?.closest(POPUP_SELECTOR) &&
                    !!element?.querySelector('[aria-expanded="true"]');
                if (
                    element?.contains(focused) ||
                    isInOwnPopup ||
                    isFormOpenFor(field)
                )
                    return;
                leaveField(field);
            });
        },
        keydown: (event: KeyboardEvent) => {
            if (event.isComposing || event.keyCode === 229) return;
            const field = getField(event.target);
            if (!field) return;
            if (event.key === 'Escape' && isOpen(field)) {
                // the same as clicking somewhere else; keeps the panel open
                event.preventDefault();
                event.stopPropagation();
                finishField(field);
            } else if (
                event.key === 'Tab' &&
                (isOpen(field) || lastLeftField === field)
            ) {
                goToNextField(field, event);
            }
        },
    };
    const goToNextField = async (field: Field, event: KeyboardEvent) => {
        const fields = getFields();
        const next = fields[fields.indexOf(field) + (event.shiftKey ? -1 : 1)];
        if (!next) return;
        event.preventDefault();
        event.stopPropagation();
        await blurField();
        leaveField(field);
        await nextTick(); // an open list keeps the focus until it is gone
        openField(next, { isExpanded: true });
    };
    // Lists and calendars are outside of the form. They take the focus a moment
    // after opening: until then nothing has it.
    const onPopupKeydown = (event: KeyboardEvent) => {
        const field = expandedField.value;
        if (event.key !== 'Tab' || !field || !isOpen(field)) return;
        if (!POPUP_FIELDS.includes(field) || isFormOpenFor(field)) return;
        const target = event.target as HTMLElement;
        if (target === document.body || target.closest(POPUP_SELECTOR)) {
            goToNextField(field, event);
        }
    };
    onMounted(() => window.addEventListener('keydown', onPopupKeydown, true));
    onBeforeUnmount(() =>
        window.removeEventListener('keydown', onPopupKeydown, true),
    );

    return {
        shownGear,
        openFields,
        failedFields,
        expandedField,
        listeners,
        isOpen,
        openField,
        finishField,
        flush,
        discard,
        /** Something stays open that would get lost */
        hasUnsaved: () => openFields.value.some(isChanged),
        isSaving: () => saving.value.length > 0,
    };
}
