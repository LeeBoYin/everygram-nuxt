const STORAGE_KEY = 'eg_gear_category_filter';

// the carried section always opens without a filter
const REMEMBERED_SECTION: TripGearType = 'wornGears';

type SavedFilters = Partial<Record<TripGearType, GearCategory[]>>;

const readSaved = (): SavedFilters => {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
        return saved && typeof saved === 'object' ? saved : {};
    } catch {
        return {};
    }
};

/**
 * Categories to filter the gears by when adding them to a trip. This device
 * remembers those of the worn section, also for other trips.
 */
export default function useGearCategoryFilter(
    getSection: () => TripGearType,
    getGears: () => Gear[],
) {
    const { categoryKeys } = useGearCategoryList();
    const picked = ref<GearCategory[]>([]);

    const load = () => {
        const saved =
            getSection() === REMEMBERED_SECTION
                ? readSaved()[REMEMBERED_SECTION]
                : undefined;
        picked.value = Array.isArray(saved) ? saved : [];
    };
    const save = (categories: GearCategory[]) => {
        picked.value = categories;
        if (getSection() !== REMEMBERED_SECTION) return;
        try {
            // drops what was once remembered for the other section
            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify({ [REMEMBERED_SECTION]: categories }),
            );
        } catch {
            // it still filters, but isn't remembered
        }
    };

    /** In display order, without deleted categories */
    const selected = computed(() =>
        categoryKeys.value.filter((key) => picked.value.includes(key)),
    );
    const toggle = (category: GearCategory) =>
        save(
            selected.value.includes(category)
                ? selected.value.filter((key) => key !== category)
                : [...selected.value, category],
        );
    const clear = () => save([]);

    // gears of a deleted category are uncategorized
    const getCategory = (gear: Gear): GearCategory =>
        categoryKeys.value.includes(gear.category) ? gear.category : 'others';
    const isShown = (gear: Gear) =>
        !selected.value.length || selected.value.includes(getCategory(gear));

    /** Those with gears, and selected ones so that they can be deselected */
    const options = computed(() => {
        const used = new Set(getGears().map(getCategory));
        return categoryKeys.value.filter(
            (key) => used.has(key) || selected.value.includes(key),
        );
    });

    return { options, selected, load, toggle, clear, getCategory, isShown };
}
