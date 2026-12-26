import { collection, doc, onSnapshot } from '~/utils/firestore/lazy';
import { mapValues as _mapValues, pickBy as _pickBy } from 'lodash-es';
import { CATEGORY_LIMIT } from '~/utils/constants/gear-categories';

/**
 * The state and actions shared by the stores of the gear and the consumable
 * categories, kept up to date with other devices.
 */
export default function useUserCategoryList<T extends CategoryConfig>({
    field,
    defaultIds,
    labelPrefix,
    resolve,
    save: saveChange,
    itemCategories,
}: {
    /** Of `userMeta` */
    field: 'gearCategories' | 'consumableCategories';
    defaultIds: string[];
    /** Text key of a default category, followed by its id */
    labelPrefix: string;
    /** The categories to use for a saved list */
    resolve: (list: T[] | undefined) => T[];
    save: (options: CategorySaveOptions) => Promise<SavedCategoryChange>;
    /** The category of each item which can be moved, by its id in `movedIds` */
    itemCategories: ComputedRef<Record<string, string>>;
}) {
    const { getFirestoreDB } = firebaseUtils;
    const { user } = storeToRefs(useUserStore());
    const { $i18n } = useNuxtApp();

    const savedList = shallowRef<T[]>();
    const isFetchingCategories = ref(true);
    let unsubscribe: (() => void) | undefined;

    // shown right away, while they are being saved
    const pendingChanges = shallowRef<CategoryChange[]>([]);
    /** In display order, without `others` */
    const categories = computed(() =>
        pendingChanges.value.reduce((list, change) => {
            try {
                return applyCategoryChange(list, change, getLabel) as T[];
            } catch {
                return list; // saving it fails, too
            }
        }, resolve(savedList.value)),
    );
    const isFull = computed(() => categories.value.length >= CATEGORY_LIMIT);

    /** A default category is translated, unless the user renamed it */
    const getLabel = ({ id, name }: { id: string; name?: string }) =>
        name ||
        $i18n.t(
            `${labelPrefix}_${(defaultIds.includes(id) ? id : 'others').toUpperCase()}`,
        );
    /** What to save for a typed name: none for the default one */
    const toSavedName = (id: string | undefined, name: string) => {
        const trimmed = name.trim();
        const isDefaultName =
            id && defaultIds.includes(id) && trimmed === getLabel({ id });
        return isDefaultName ? undefined : trimmed;
    };

    // Items moved by a saved change. The list shows the change before their
    // listener has heard of it, so until then they count where they went.
    const moves = shallowRef<Record<string, { from: string; to: string }>>({});
    const keepUnheard = (all: typeof moves.value) =>
        _pickBy(all, ({ from }, id) => itemCategories.value[id] === from);
    watch(itemCategories, () => {
        moves.value = keepUnheard(moves.value);
    });
    // The saved list may also be heard of before the backend has answered: the
    // items of a category which it shows as moved count there right away.
    const savingMove = shallowRef<CategoryChange>();
    const unansweredMove = computed(() => {
        const change = savingMove.value;
        if (change?.type !== 'delete') return;
        const isListed = resolve(savedList.value).some(
            ({ id }) => id === change.id,
        );
        return isListed ? undefined : { from: change.id, to: change.moveTo };
    });
    const shownItemCategories = computed(() =>
        _mapValues(itemCategories.value, (category, id) => {
            const move = moves.value[id] ?? unansweredMove.value;
            return move?.from === category ? move.to : category;
        }),
    );
    const addMoves = (ids: string[], from: string, to: string) => {
        moves.value = keepUnheard({
            ...moves.value,
            ...Object.fromEntries(ids.map((id) => [id, { from, to }])),
        });
    };

    const initialize = () => {
        if (unsubscribe || !user.value) return;
        unsubscribe = onSnapshot(
            doc(getFirestoreDB(), 'userMeta', user.value.uid),
            (snapshot) => {
                savedList.value = (snapshot.data() as UserMeta | undefined)?.[
                    field
                ]?.list as T[] | undefined;
                isFetchingCategories.value = false;
            },
            (error) => {
                console.error('Failed to listen to categories', error);
                isFetchingCategories.value = false;
            },
        );
    };

    const destroy = () => {
        unsubscribe?.();
        unsubscribe = undefined;
        savedList.value = undefined;
        pendingChanges.value = [];
        savingMove.value = undefined;
        moves.value = {};
        isFetchingCategories.value = true;
    };

    // one after another, so quick changes don't conflict with each other
    let queue: Promise<unknown> = Promise.resolve();
    const save = (change: CategoryChange, restored?: RestoredItems) => {
        const userId = user.value?.uid;
        if (!userId) throw new Error('Not signed in');
        const isShownEarly =
            change.type === 'update' || change.type === 'reorder';
        if (isShownEarly) {
            pendingChanges.value = [...pendingChanges.value, change];
        }
        const saving = queue.then(async () => {
            if (!navigator.onLine) throw new Error('Offline');
            savingMove.value = change;
            const result = await saveChange({
                db: getFirestoreDB(),
                userId,
                change,
                getLabel,
                restored,
            });
            // the snapshot arrives a moment later
            if (user.value?.uid === userId) {
                savedList.value = result.list as T[];
                if (change.type === 'delete') {
                    addMoves(result.movedIds, change.id, change.moveTo);
                } else if (change.type === 'restore' && restored) {
                    addMoves(
                        result.movedIds,
                        restored.movedTo,
                        change.category.id,
                    );
                }
            }
            finish();
            return result;
        });
        const finish = () => {
            savingMove.value = undefined;
            pendingChanges.value = pendingChanges.value.filter(
                (other) => other !== change,
            );
        };
        queue = saving.catch(finish);
        return saving;
    };

    const createCategory = async (
        fields: CategoryFields & { name: string },
    ) => {
        const id = `c_${doc(collection(getFirestoreDB(), 'gear')).id}`;
        const category = { ...fields, id, name: fields.name.trim() };
        return { ...(await save({ type: 'create', category })), category };
    };

    const updateCategory = (
        change: Omit<CategoryChange & { type: 'update' }, 'type'>,
    ) => save({ type: 'update', ...change });

    const reorderCategories = (ids: string[]) => save({ type: 'reorder', ids });

    /** `undo` brings the category back, with the items moved out of it. */
    const deleteCategory = async (id: string, moveTo = 'others') => {
        const index = categories.value.findIndex(
            (category) => category.id === id,
        );
        const category = categories.value[index];
        const result = await save({ type: 'delete', id, moveTo });
        return {
            ...result,
            undo: () =>
                save(
                    { type: 'restore', category: category!, index },
                    { ids: result.movedIds, movedTo: moveTo },
                ),
        };
    };

    return {
        categories,
        shownItemCategories,
        isFetchingCategories,
        isFull,
        getLabel,
        toSavedName,
        initialize,
        destroy,
        createCategory,
        updateCategory,
        reorderCategories,
        deleteCategory,
    };
}
