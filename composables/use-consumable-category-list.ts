import type { InjectionKey, MaybeRefOrGetter } from 'vue';
import {
    CONSUMABLE_CATEGORIES,
    CONSUMABLE_CATEGORY_COLOR,
    resolveConsumableCategories,
} from '~/utils/constants/consumable-categories';

const PROVIDED_CATEGORIES: InjectionKey<
    MaybeRefOrGetter<ConsumableCategoryConfig[] | undefined>
> = Symbol('consumable-categories');

/** Like `provideGearCategories` */
export const provideConsumableCategories = (
    categories: MaybeRefOrGetter<ConsumableCategoryConfig[] | undefined>,
) => provide(PROVIDED_CATEGORIES, categories);

/**
 * The consumable categories to show here. A consumable in a category which
 * doesn't exist (anymore) is always shown as uncategorized.
 */
export default function useConsumableCategoryList() {
    const provided = hasInjectionContext()
        ? inject(PROVIDED_CATEGORIES, null)
        : null;
    const store = useUserConsumableCategoriesStore();

    /** In display order, without `others` */
    const categories = computed(() =>
        provided === null
            ? store.categories
            : resolveConsumableCategories(toValue(provided)),
    );
    /** In display order, `others` is the last one */
    const categoryKeys = computed<ConsumableCategory[]>(() => [
        ...categories.value.map(({ id }) => id),
        'others',
    ]);

    const findCategory = (id?: string) =>
        categories.value.find((category) => category.id === id);

    const getCategoryStyle = (id?: string): CategoryData => {
        const category = findCategory(id);
        return category
            ? { icon: category.icon, color: CONSUMABLE_CATEGORY_COLOR }
            : CONSUMABLE_CATEGORIES.others;
    };

    const getCategoryLabel = (id?: string) =>
        store.getLabel(findCategory(id) ?? { id: 'others' });

    return { categories, categoryKeys, getCategoryStyle, getCategoryLabel };
}
