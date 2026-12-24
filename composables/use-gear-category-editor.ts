import { pick as _pick } from 'lodash-es';
import {
    GEAR_CATEGORY_LIMIT,
    GEAR_CATEGORY_MAX_MOVED_GEARS,
} from '~/utils/constants/gear-categories';

type Draft = { name: string; icon: string; color: string };
type Update = Omit<GearCategoryChange & { type: 'update' }, 'type'>;
type Conflict = {
    /** Shown for a name that was reset */
    defaultName: string;
    conflicts: GearCategoryConflict[];
    choose: (isMine: boolean) => void;
};

const FIELDS = ['name', 'icon', 'color'] as const;
const NEW_ICON = 'hiking';

/**
 * Creates, edits, sorts and deletes gear categories, and asks the user when
 * another device changed the same thing. The state of one form at a time.
 */
export default function useGearCategoryEditor({
    createdMessage = 'FEEDBACK_CATEGORY_CREATED',
    isInPanel = false,
}: {
    /** Text key, with the `name` of the new category */
    createdMessage?: string;
    /** Confirms in the open `FormPanel` instead of at the top of the page */
    isInPanel?: boolean;
} = {}) {
    const { t } = useI18n();
    const store = useUserGearCategoriesStore();
    const { categories, gearCounts, isFetchingCategories } = storeToRefs(store);
    const { getLabel } = store;
    const { showStatus, hideStatus } = useStatusChip();
    const { errorToast } = useErrorToast();
    const confirm = useConfirmDialog();

    const inform = (header: string, message: string) =>
        confirm.require({
            header,
            message,
            hideReject: true,
            acceptLabel: t('ACTION_GOT_IT'),
        });

    // the list as last shown or saved here, to tell when others changed it
    let knownList = categories.value;
    watch(isFetchingCategories, () => {
        knownList = categories.value;
    });
    const isSyncedWith = (result: SavedGearCategoryChange) => {
        const isSynced = isGearCategoryListChanged(knownList, result.latest);
        knownList = result.list;
        return isSynced;
    };
    const showSaved = (
        result: SavedGearCategoryChange,
        message: string,
        undo?: () => void,
    ) =>
        showStatus(
            isSyncedWith(result) ? t('FEEDBACK_CATEGORY_SYNCED') : message,
            { undo, isInPanel },
        );

    // the form
    const isCreating = ref(false);
    const editingId = ref<GearCategoryId>();
    const isOpen = computed(() => isCreating.value || !!editingId.value);
    const isSaving = ref(false);
    const nameError = ref('');
    const colorError = ref('');
    const draft = reactive<Draft>({ name: '', icon: '', color: '' });
    // what is saved, as far as this form knows
    let base: GearCategoryFields = { icon: '', color: '' };
    let swapWith: GearCategoryId | undefined;

    const findCategory = (id?: string) =>
        categories.value.find((category) => category.id === id);

    const clearErrors = () => {
        nameError.value = '';
        colorError.value = '';
    };
    const resetForm = (category: GearCategoryConfig) => {
        base = _pick(category, FIELDS);
        swapWith = undefined;
        clearErrors();
        Object.assign(draft, { ...base, name: getLabel(category) });
    };
    const openCreate = () => {
        clearErrors();
        swapWith = undefined;
        editingId.value = undefined;
        Object.assign(draft, {
            name: '',
            icon: NEW_ICON,
            color: getFreeGearCategoryColors(categories.value)[0] ?? '',
        });
        isCreating.value = true;
    };
    const openEdit = (id: GearCategoryId) => {
        const category = findCategory(id);
        if (!category) return;
        resetForm(category);
        isCreating.value = false;
        editingId.value = id;
    };
    const close = () => {
        isCreating.value = false;
        editingId.value = undefined;
        clearErrors();
    };

    const informDeleted = (name: string) =>
        inform(
            t('TITLE_CATEGORY_DELETED', { name }),
            t('MESSAGE_CATEGORY_DELETED'),
        );

    const getChangedFields = (): Partial<GearCategoryFields> => {
        const values: GearCategoryFields = {
            name: store.toSavedName(editingId.value, draft.name),
            icon: draft.icon,
            color: draft.color,
        };
        return _pick(
            values,
            FIELDS.filter((field) => values[field] !== base[field]),
        );
    };
    // `draft` is read, so it also updates in a template
    const hasChanges = () =>
        isCreating.value
            ? !!draft.name.trim()
            : !!editingId.value && Object.keys(getChangedFields()).length > 0;

    const validate = () => {
        const name = draft.name.trim();
        if (!name) nameError.value = t('ERROR_CATEGORY_NAME_REQUIRED');
        else if (
            isGearCategoryNameTaken(
                categories.value,
                name,
                getLabel,
                editingId.value,
            )
        ) {
            nameError.value = t('ERROR_CATEGORY_NAME_TAKEN');
        } else nameError.value = '';
        return !nameError.value;
    };

    const conflict = shallowRef<Conflict>();
    const askConflict = (
        id: GearCategoryId,
        conflicts: GearCategoryConflict[],
    ) =>
        new Promise<boolean>((resolve) => {
            conflict.value = {
                conflicts,
                defaultName: getLabel({ id }),
                choose: (isMine) => {
                    conflict.value = undefined;
                    resolve(isMine);
                },
            };
        });

    /** The form follows, if it still shows the category */
    const refreshForm = (id: GearCategoryId) => {
        const category = findCategory(id);
        if (editingId.value === id && category) resetForm(category);
    };

    /** Saves an update. Returns whether nothing is left to do for the user. */
    const submitUpdate = async (
        update: Update,
        options: { isUndo?: boolean } = {},
    ): Promise<boolean> => {
        const { id, fields } = update;
        const name = getLabel({ id, name: update.base.name });
        const swapped = findCategory(update.swapWith);
        let result: SavedGearCategoryChange;
        try {
            result = await store.updateCategory(update);
        } catch (error) {
            return handleUpdateError(error, update, name, options);
        }
        const undo = () => {
            const previous = Object.fromEntries(
                Object.keys(fields).map((field) => [
                    field,
                    update.base[field as keyof GearCategoryFields],
                ]),
            );
            return submitUpdate(
                {
                    id,
                    fields: previous,
                    base: { ...update.base, ...fields },
                    swapWith: update.swapWith,
                },
                { isUndo: true },
            );
        };
        if (options.isUndo) {
            refreshForm(id);
            showSaved(result, t('FEEDBACK_UNDONE'));
        } else {
            showSaved(
                result,
                swapped && fields.color
                    ? t('FEEDBACK_CATEGORY_COLOR_SWAPPED', {
                          name: getLabel(swapped),
                      })
                    : t('FEEDBACK_SAVED'),
                undo,
            );
        }
        return true;
    };

    const handleUpdateError = async (
        error: unknown,
        update: Update,
        name: string,
        options: { isUndo?: boolean },
    ): Promise<boolean> => {
        const { id, fields } = update;
        if (isGearCategoryError(error, 'conflict')) {
            const { conflicts, latest } = error.details;
            const latestBase = _pick(latest, FIELDS);
            const isMine = await askConflict(id, conflicts);
            knownList = categories.value; // the user knows about it now
            const kept = isMine
                ? fields
                : _pick(
                      fields,
                      (
                          Object.keys(fields) as (keyof GearCategoryFields)[]
                      ).filter(
                          (key) =>
                              !conflicts.some(({ field }) => field === key),
                      ),
                  );
            const isDone =
                !Object.keys(kept).length ||
                (await submitUpdate(
                    { ...update, fields: kept, base: latestBase },
                    options,
                ));
            if (isDone) refreshForm(id);
            return isDone;
        }
        if (isGearCategoryError(error, 'deleted')) {
            if (editingId.value === id) close();
            informDeleted(name);
            return true;
        }
        const isNameTaken = isGearCategoryError(error, 'name-taken');
        if (isNameTaken || isGearCategoryError(error, 'color-taken')) {
            // back in the form with what was picked, to choose another one
            const category = findCategory(id);
            if (!category) return true;
            const typedName = getLabel({
                id,
                name: 'name' in fields ? fields.name : category.name,
            });
            openEdit(id);
            Object.assign(draft, fields, { name: typedName });
            if (isNameTaken) nameError.value = t('ERROR_CATEGORY_NAME_TAKEN');
            else showColorTaken(error as GearCategoryError<'color-taken'>);
            return false;
        }
        // may be shown already
        base = _pick(findCategory(id) ?? base, FIELDS);
        errorToast(t('ERROR_SAVE_CATEGORY'), error);
        return false;
    };
    const showColorTaken = ({ details }: GearCategoryError<'color-taken'>) => {
        colorError.value = t('ERROR_CATEGORY_COLOR_TAKEN', {
            name: getLabel(details.by),
        });
    };

    /**
     * Saves the edited category. Returns `false` when the form can't be left,
     * else a promise which tells whether it was saved.
     */
    const saveEdit = () => {
        const id = editingId.value;
        if (!id || !hasChanges()) return Promise.resolve(true);
        if (!validate() || colorError.value) return false;
        const update = { id, fields: getChangedFields(), base, swapWith };
        // the next change starts from here
        base = { ...base, ...update.fields };
        swapWith = undefined;
        hideStatus(); // its undo button belongs to the previous change
        return submitUpdate(update);
    };

    /** Saves and waits, for forms with a save button. */
    const saveAndClose = async () => {
        if (isSaving.value) return;
        isSaving.value = true;
        try {
            if (await (isCreating.value ? saveNew() : saveEdit())) close();
        } finally {
            isSaving.value = false;
        }
    };

    const createdId = ref<GearCategoryId>();
    const saveNew = async () => {
        if (!validate()) return false;
        colorError.value = '';
        try {
            const result = await store.createCategory({ ...draft });
            createdId.value = result.category.id;
            showSaved(
                result,
                t(createdMessage, { name: result.category.name }),
            );
            return true;
        } catch (error) {
            if (isGearCategoryError(error, 'limit')) {
                inform(
                    t('TITLE_CATEGORY_LIMIT', { num: GEAR_CATEGORY_LIMIT }),
                    t('MESSAGE_CATEGORY_LIMIT'),
                );
                return true;
            }
            if (isGearCategoryError(error, 'name-taken')) {
                nameError.value = t('ERROR_CATEGORY_NAME_TAKEN');
            } else if (isGearCategoryError(error, 'color-taken')) {
                showColorTaken(error);
            } else {
                errorToast(t('ERROR_SAVE_CATEGORY'), error);
            }
            return false;
        }
    };

    /** Leaves a color which can't be used, to close the form */
    const dropTakenColor = () => {
        if (!colorError.value) return;
        draft.color = base.color;
        colorError.value = '';
        swapWith = undefined;
    };

    const pickColor = (color: string) => {
        colorError.value = '';
        draft.color = color;
        swapWith = isCreating.value
            ? undefined
            : categories.value.find(
                  (category) =>
                      category.id !== editingId.value &&
                      category.color === color,
              )?.id;
    };

    const reorder = async (ids: GearCategoryId[], isUndo = false) => {
        const previousIds = categories.value.map(({ id }) => id);
        try {
            const result = await store.reorderCategories(ids);
            if (isUndo) showSaved(result, t('FEEDBACK_UNDONE'));
            else {
                showSaved(result, t('FEEDBACK_CATEGORY_SORTED'), () =>
                    reorder(previousIds, true),
                );
            }
        } catch (error) {
            errorToast(t('ERROR_SAVE_CATEGORY'), error);
        }
    };

    // deleting
    const deleting = shallowRef<GearCategoryConfig>();
    const deletingCount = computed(
        () => gearCounts.value[deleting.value?.id ?? '']?.total ?? 0,
    );
    const moveTo = ref<GearCategoryId | 'others'>();
    const moveToError = ref('');
    const isDeleting = ref(false);
    // another device may delete it, and the list no longer has its name then
    let moveToName = '';
    watch(moveTo, (id) => {
        if (id) moveToName = getLabel(findCategory(id) ?? { id: 'others' });
    });

    const informTooManyGears = (
        category: GearCategoryConfig,
        { total, archived }: GearCategoryCount,
    ) =>
        inform(
            t('TITLE_CATEGORY_CANNOT_DELETE', { name: getLabel(category) }),
            t(
                archived
                    ? 'MESSAGE_CATEGORY_TOO_MANY_GEARS_ARCHIVED'
                    : 'MESSAGE_CATEGORY_TOO_MANY_GEARS',
                {
                    total,
                    archived,
                    limit: GEAR_CATEGORY_MAX_MOVED_GEARS,
                    num: total - GEAR_CATEGORY_MAX_MOVED_GEARS,
                },
            ),
        );

    const askDelete = () => {
        const category = findCategory(editingId.value);
        if (!category) return;
        const count = gearCounts.value[category.id];
        if (count && count.total > GEAR_CATEGORY_MAX_MOVED_GEARS) {
            informTooManyGears(category, count);
            return;
        }
        moveTo.value = 'others';
        moveToError.value = '';
        deleting.value = category;
    };
    const cancelDelete = () => {
        if (!isDeleting.value) deleting.value = undefined;
    };
    const confirmDelete = async () => {
        const category = deleting.value;
        const target = moveTo.value;
        if (!category || !target || isDeleting.value) return;
        const name = getLabel(category);
        const targetName = moveToName;
        isDeleting.value = true;
        try {
            const result = await store.deleteCategory(category.id, target);
            deleting.value = undefined;
            close();
            const num = result.movedGearIds.length;
            showSaved(
                result,
                num
                    ? t('FEEDBACK_CATEGORY_DELETED_MOVED', {
                          name,
                          num,
                          target: targetName,
                      })
                    : t('FEEDBACK_CATEGORY_DELETED', { name }),
                () => undoDelete(result.undo, name),
            );
        } catch (error) {
            if (isGearCategoryError(error, 'target-deleted')) {
                moveTo.value = undefined;
                moveToError.value = t('ERROR_CATEGORY_TARGET_DELETED', {
                    name: targetName,
                });
                return;
            }
            deleting.value = undefined;
            if (isGearCategoryError(error, 'deleted')) {
                close(); // that is what the user wanted
                showStatus(t('FEEDBACK_CATEGORY_SYNCED'));
            } else if (isGearCategoryError(error, 'too-many-gears')) {
                informTooManyGears(category, error.details);
            } else {
                errorToast(t('ERROR_SAVE_CATEGORY'), error);
            }
        } finally {
            isDeleting.value = false;
        }
    };
    const undoDelete = async (
        undo: () => Promise<SavedGearCategoryChange>,
        name: string,
    ) => {
        try {
            showSaved(await undo(), t('FEEDBACK_UNDONE'));
        } catch (error) {
            const isNameTaken = isGearCategoryError(error, 'name-taken');
            if (isNameTaken || isGearCategoryError(error, 'limit')) {
                inform(
                    t('TITLE_CATEGORY_CANNOT_RESTORE', { name }),
                    isNameTaken
                        ? t('MESSAGE_CATEGORY_RESTORE_NAME')
                        : t('MESSAGE_CATEGORY_RESTORE_LIMIT', {
                              num: GEAR_CATEGORY_LIMIT,
                          }),
                );
            } else {
                errorToast(t('ERROR_SAVE_CATEGORY'), error);
            }
        }
    };
    // deleted on another device while it is open here
    watch(categories, () => {
        const id = editingId.value;
        if (!id || isDeleting.value || findCategory(id)) return;
        const isChanged = hasChanges();
        deleting.value = undefined;
        close();
        if (isChanged) informDeleted(getLabel({ id, name: base.name }));
        else showStatus(t('FEEDBACK_CATEGORY_SYNCED'));
    });
    watch(moveTo, (value) => {
        if (value) moveToError.value = '';
    });

    return {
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
    };
}
