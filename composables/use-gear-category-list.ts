import type { InjectionKey, MaybeRefOrGetter } from 'vue';
import {
    GEAR_CATEGORIES,
    findGearCategory,
    resolveGearCategories,
} from '~/utils/constants/gear-categories';

const PROVIDED_CATEGORIES: InjectionKey<
    MaybeRefOrGetter<GearCategoryConfig[] | undefined>
> = Symbol('gear-categories');

/**
 * Shows everything below with other categories than the ones of the user, e.g.
 * those published with a trip. `undefined` gives the default categories.
 */
export const provideGearCategories = (
    categories: MaybeRefOrGetter<GearCategoryConfig[] | undefined>,
) => provide(PROVIDED_CATEGORIES, categories);

/**
 * The gear categories to show here. A gear in a category which doesn't exist
 * (anymore) is always shown as uncategorized.
 */
export default function useGearCategoryList() {
    const provided = hasInjectionContext()
        ? inject(PROVIDED_CATEGORIES, null)
        : null;
    const store = useUserGearCategoriesStore();

    /** In display order, without `others` */
    const categories = computed(() =>
        provided === null
            ? store.categories
            : resolveGearCategories(toValue(provided)),
    );
    /** In display order, `others` is the last one */
    const categoryKeys = computed<GearCategory[]>(() => [
        ...categories.value.map(({ id }) => id),
        'others',
    ]);

    const getCategoryStyle = (id?: string): { icon: string; color: string } =>
        findGearCategory(categories.value, id) ?? GEAR_CATEGORIES.others;

    /** Of something selected, in the color of its category */
    const getSelectedStyle = (id?: string) => {
        const { color } = getCategoryStyle(id);
        return {
            backgroundColor: `color-mix(in srgb, ${color} 13%, var(--surface-card))`,
            borderColor: `color-mix(in srgb, ${color} 80%, transparent)`,
        };
    };

    const getCategoryLabel = (id?: string) =>
        store.getLabel(
            findGearCategory(categories.value, id) ?? { id: 'others' },
        );

    return {
        categories,
        categoryKeys,
        getCategoryStyle,
        getSelectedStyle,
        getCategoryLabel,
    };
}
