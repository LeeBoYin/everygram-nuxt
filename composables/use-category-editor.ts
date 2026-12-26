import { pick as _pick } from 'lodash-es';
import {
    CATEGORY_LIMIT,
    CATEGORY_MAX_MOVED_ITEMS,
} from '~/utils/constants/gear-categories';

type Draft = { name: string; icon: string; color: string };
type Update = Omit<CategoryChange & { type: 'update' }, 'type'>;
type Conflict = {
    /** Shown for a name that was reset */
    defaultName: string;
    conflicts: CategoryConflict[];
    choose: (isMine: boolean) => void;
};

/**
 * Creates, edits, sorts and deletes categories, and asks the user when
 * another device changed the same thing. The state of one form at a time.
 */
export default function useCategoryEditor({
    kind,
    createdMessage = 'FEEDBACK_CATEGORY_CREATED',
    isInPanel = false,
}: {
    kind: CategoryKind;
    /** Text key, with the `name` of the new category */
    createdMessage?: string;
    /** Confirms in the open `FormPanel` instead of at the top of the page */
    isInPanel?: boolean;
}) {
    const { t } = useI18n();
    const { store, hasColor, getNewIcon, texts } = useCategoryKind(kind);
    const categoryFields: (keyof CategoryFields)[] = hasColor
        ? ['name', 'icon', 'color']
        : ['name', 'icon'];
    const { counts, isFetchingCategories } = storeToRefs(store);
    const categories = computed<CategoryConfig[]>(() => store.categories);
    const { getLabel } = store;
    const { showStatus, hideStatus } = useStatusChip();
    const { errorToast } = useErrorToast();
    const { infoToast } = useAppToast();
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
    const isSyncedWith = (result: SavedCategoryChange) => {
        const isSynced = isCategoryListChanged(knownList, result.latest);
        knownList = result.list;
        return isSynced;
    };
    const showSaved = (
        result: SavedCategoryChange,
        message: string,
        undo?: () => void,
    ) =>
        showStatus(
            isSyncedWith(result) ? t('FEEDBACK_CATEGORY_SYNCED') : message,
            { undo, isInPanel },
        );

    // the form
    const isCreating = ref(false);
    const editingId = ref<string>();
    const isOpen = computed(() => isCreating.value || !!editingId.value);
    const isSaving = ref(false);
    const nameError = ref('');
    const colorError = ref('');
    const draft = reactive<Draft>({ name: '', icon: '', color: '' });
    // what is saved, as far as this form knows
    let base: CategoryFields = { icon: '', color: '' };
    let swapWith: string | undefined;

    const findCategory = (id?: string) =>
        categories.value.find((category) => category.id === id);

    const clearErrors = () => {
        nameError.value = '';
        colorError.value = '';
    };
    const resetForm = (category: CategoryConfig) => {
        base = _pick(category, categoryFields);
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
            icon: getNewIcon(),
            color: hasColor
                ? (getFreeGearCategoryColors(categories.value)[0] ?? '')
                : '',
        });
        isCreating.value = true;
    };
    const openEdit = (id: string) => {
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

    const getChangedFields = (): Partial<CategoryFields> => {
        const values: CategoryFields = {
            name: store.toSavedName(editingId.value, draft.name),
            icon: draft.icon,
            color: draft.color,
        };
        return _pick(
            values,
            categoryFields.filter((field) => values[field] !== base[field]),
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
            isCategoryNameTaken(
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
    const askConflict = (id: string, conflicts: CategoryConflict[]) =>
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
    const refreshForm = (id: string) => {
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
        let result: SavedCategoryChange;
        try {
            result = await store.updateCategory(update);
        } catch (error) {
            return handleUpdateError(error, update, name, options);
        }
        const undo = () => {
            const previous = Object.fromEntries(
                Object.keys(fields).map((field) => [
                    field,
                    update.base[field as keyof CategoryFields],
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
        if (isCategoryError(error, 'conflict')) {
            const { conflicts, latest } = error.details;
            const latestBase = _pick(latest, categoryFields);
            const isMine = await askConflict(id, conflicts);
            knownList = categories.value; // the user knows about it now
            const kept = isMine
                ? fields
                : _pick(
                      fields,
                      (Object.keys(fields) as (keyof CategoryFields)[]).filter(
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
        if (isCategoryError(error, 'deleted')) {
            if (editingId.value === id) close();
            informDeleted(name);
            return true;
        }
        const isNameTaken = isCategoryError(error, 'name-taken');
        if (isNameTaken || isCategoryError(error, 'color-taken')) {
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
            else showColorTaken(error as CategoryError<'color-taken'>);
            return false;
        }
        // may be shown already
        base = _pick(findCategory(id) ?? base, categoryFields);
        errorToast(t('ERROR_SAVE_CATEGORY'), error);
        return false;
    };
    const showColorTaken = ({ details }: CategoryError<'color-taken'>) => {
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

    const createdId = ref<string>();
    const saveNew = async () => {
        if (!validate()) return false;
        colorError.value = '';
        try {
            const result = await store.createCategory(
                _pick(draft, categoryFields) as CategoryFields & {
                    name: string;
                },
            );
            createdId.value = result.category.id;
            // consumable categories have no event
            if (kind === 'gear') {
                analyticsUtils.log(
                    constants.ANALYTICS_EVENTS.CREATE_GEAR_CATEGORY,
                    { source: isInPanel ? 'gear-form' : 'categories' },
                );
            }
            showSaved(
                result,
                t(createdMessage, { name: result.category.name }),
            );
            // the page of the categories says it above the list
            if (isInPanel && result.list.length >= CATEGORY_LIMIT) {
                infoToast(t('INFO_CATEGORY_LIMIT', { num: CATEGORY_LIMIT }));
            }
            return true;
        } catch (error) {
            if (isCategoryError(error, 'limit')) {
                inform(
                    t('TITLE_CATEGORY_LIMIT', { num: CATEGORY_LIMIT }),
                    t('MESSAGE_CATEGORY_LIMIT'),
                );
                return true;
            }
            if (isCategoryError(error, 'name-taken')) {
                nameError.value = t('ERROR_CATEGORY_NAME_TAKEN');
            } else if (isCategoryError(error, 'color-taken')) {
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
        draft.color = base.color ?? '';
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

    const reorder = async (ids: string[], isUndo = false) => {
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
    const deleting = shallowRef<CategoryConfig>();
    const deletingCount = computed<CategoryCount>(
        () => counts.value[deleting.value?.id ?? ''] ?? { total: 0 },
    );
    const moveTo = ref<string>();
    const moveToError = ref('');
    const isDeleting = ref(false);
    // another device may delete it, and the list no longer has its name then
    let moveToName = '';
    watch(moveTo, (id) => {
        if (!id) return;
        moveToName = getLabel(findCategory(id) ?? { id: 'others' });
        moveToError.value = '';
    });
    const dropDeletedTarget = () => {
        moveTo.value = undefined;
        moveToError.value = t('ERROR_CATEGORY_TARGET_DELETED', {
            name: moveToName,
        });
    };
    // say it as soon as this device hears of it, not only when confirming
    watch(categories, () => {
        const id = moveTo.value;
        if (!deleting.value || !id || id === 'others') return;
        const target = findCategory(id);
        if (target) moveToName = getLabel(target);
        else dropDeletedTarget();
    });

    const informTooMany = (
        category: CategoryConfig,
        { total, archived }: CategoryCount,
    ) =>
        inform(
            t('TITLE_CATEGORY_CANNOT_DELETE', { name: getLabel(category) }),
            t(archived ? `${texts.tooMany}_ARCHIVED` : texts.tooMany, {
                total,
                archived: archived ?? 0,
                limit: CATEGORY_MAX_MOVED_ITEMS,
                num: total - CATEGORY_MAX_MOVED_ITEMS,
            }),
        );

    const askDelete = () => {
        const category = findCategory(editingId.value);
        if (!category) return;
        const count = counts.value[category.id];
        if (count && count.total > CATEGORY_MAX_MOVED_ITEMS) {
            informTooMany(category, count);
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
            const num = result.movedIds.length;
            showSaved(
                result,
                num
                    ? t(texts.deletedMoved, {
                          name,
                          num,
                          target: targetName,
                      })
                    : t('FEEDBACK_CATEGORY_DELETED', { name }),
                () => undoDelete(result.undo, name),
            );
        } catch (error) {
            if (isCategoryError(error, 'target-deleted')) {
                dropDeletedTarget();
                return;
            }
            deleting.value = undefined;
            if (isCategoryError(error, 'deleted')) {
                close(); // that is what the user wanted
                showStatus(t('FEEDBACK_CATEGORY_SYNCED'));
            } else if (isCategoryError(error, 'too-many-items')) {
                informTooMany(category, error.details);
            } else {
                errorToast(t('ERROR_SAVE_CATEGORY'), error);
            }
        } finally {
            isDeleting.value = false;
        }
    };
    const undoDelete = async (
        undo: () => Promise<SavedCategoryChange>,
        name: string,
    ) => {
        try {
            showSaved(await undo(), t('FEEDBACK_UNDONE'));
        } catch (error) {
            const isNameTaken = isCategoryError(error, 'name-taken');
            if (isNameTaken || isCategoryError(error, 'limit')) {
                inform(
                    t('TITLE_CATEGORY_CANNOT_RESTORE', { name }),
                    isNameTaken
                        ? t('MESSAGE_CATEGORY_RESTORE_NAME')
                        : t('MESSAGE_CATEGORY_RESTORE_LIMIT', {
                              num: CATEGORY_LIMIT,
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
