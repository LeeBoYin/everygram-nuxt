import { collection, doc, onSnapshot } from 'firebase/firestore';
import {
    GEAR_CATEGORY_KEYS,
    GEAR_CATEGORY_LIMIT,
    findGearCategory,
    isCustomGearCategoryId,
    resolveGearCategories,
} from '~/utils/constants/gear-categories';

type NewGearCategory = Required<GearCategoryFields>;

/** The gear categories of the user, kept up to date with other devices. */
export const useUserGearCategoriesStore = defineStore(
    'userGearCategoriesStore',
    () => {
        const db = firebaseUtils.getFirestoreDB();
        const { user } = storeToRefs(useUserStore());
        const { gears } = storeToRefs(useUserGearsStore());
        const { $i18n } = useNuxtApp();

        const savedList = shallowRef<GearCategoryConfig[]>();
        const isFetchingCategories = ref(true);
        let unsubscribe: (() => void) | undefined;

        // shown right away, while they are being saved
        const pendingChanges = shallowRef<GearCategoryChange[]>([]);
        /** In display order, without `others` */
        const categories = computed(() =>
            pendingChanges.value.reduce((list, change) => {
                try {
                    return applyGearCategoryChange(list, change, getLabel);
                } catch {
                    return list; // saving it fails, too
                }
            }, resolveGearCategories(savedList.value)),
        );
        const isFull = computed(
            () => categories.value.length >= GEAR_CATEGORY_LIMIT,
        );
        /** Including archived gears and the ones for a single trip */
        const gearCounts = computed(() => {
            const counts: Record<string, GearCategoryCount> = {};
            gears.value.forEach(({ category, isArchived }) => {
                const id =
                    findGearCategory(categories.value, category)?.id ??
                    'others';
                const count = (counts[id] ??= { total: 0, archived: 0 });
                count.total += 1;
                if (isArchived) count.archived += 1;
            });
            return counts;
        });

        /** A default category is translated, unless the user renamed it */
        const getLabel = ({ id, name }: { id: string; name?: string }) =>
            name ||
            $i18n.t(
                GEAR_CATEGORY_KEYS.includes(id as DefaultGearCategory)
                    ? `GEAR_CATEGORY_${id.toUpperCase()}`
                    : 'GEAR_CATEGORY_OTHERS',
            );
        /** What to save for a typed name: none for the default one */
        const toSavedName = (id: GearCategoryId | undefined, name: string) => {
            const trimmed = name.trim();
            const isDefaultName =
                id &&
                !isCustomGearCategoryId(id) &&
                trimmed === getLabel({ id });
            return isDefaultName ? undefined : trimmed;
        };

        const initialize = () => {
            if (unsubscribe || !user.value) return;
            unsubscribe = onSnapshot(
                doc(db, 'userMeta', user.value.uid),
                (snapshot) => {
                    savedList.value = (snapshot.data() as UserMeta | undefined)
                        ?.gearCategories?.list;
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
            isFetchingCategories.value = true;
        };

        // one after another, so quick changes don't conflict with each other
        let queue: Promise<unknown> = Promise.resolve();
        const save = (
            change: GearCategoryChange,
            restoredGears?: { ids: string[]; movedTo: string },
        ) => {
            const userId = user.value?.uid;
            if (!userId) throw new Error('Not signed in');
            const isShownEarly =
                change.type === 'update' || change.type === 'reorder';
            if (isShownEarly) {
                pendingChanges.value = [...pendingChanges.value, change];
            }
            const saving = queue.then(async () => {
                if (!navigator.onLine) throw new Error('Offline');
                const result = await saveGearCategoryChange({
                    db,
                    userId,
                    change,
                    getLabel,
                    restoredGears,
                });
                // the snapshot arrives a moment later
                if (user.value?.uid === userId) savedList.value = result.list;
                finish();
                return result;
            });
            const finish = () => {
                pendingChanges.value = pendingChanges.value.filter(
                    (other) => other !== change,
                );
            };
            queue = saving.catch(finish);
            return saving;
        };

        const createCategory = async (fields: NewGearCategory) => {
            const id: CustomGearCategoryId = `c_${doc(collection(db, 'gear')).id}`;
            const category = { ...fields, id, name: fields.name.trim() };
            return { ...(await save({ type: 'create', category })), category };
        };

        const updateCategory = (
            change: Omit<GearCategoryChange & { type: 'update' }, 'type'>,
        ) => save({ type: 'update', ...change });

        const reorderCategories = (ids: GearCategoryId[]) =>
            save({ type: 'reorder', ids });

        /** `undo` brings the category back, with the gears moved out of it. */
        const deleteCategory = async (
            id: GearCategoryId,
            moveTo: GearCategoryId | 'others' = 'others',
        ) => {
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
                        { ids: result.movedGearIds, movedTo: moveTo },
                    ),
            };
        };

        return {
            categories,
            isFetchingCategories,
            isFull,
            gearCounts,
            getLabel,
            toSavedName,
            initialize,
            destroy,
            createCategory,
            updateCategory,
            reorderCategories,
            deleteCategory,
        };
    },
);
