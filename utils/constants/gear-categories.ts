const GEAR_CATEGORIES: Record<DefaultGearCategory, CategoryData> = {
    accessories: {
        icon: 'atr',
        color: '#A795B9',
    },
    packs: {
        icon: 'backpack',
        color: '#7C909B',
    },
    clothing: {
        icon: 'apparel',
        color: '#C78954',
    },
    cooking: {
        icon: 'skillet',
        color: '#B18688',
    },
    electronics: {
        icon: 'devices_other',
        color: '#D2C47C',
    },
    photography: {
        icon: 'photo_camera',
        color: '#739965',
    },
    hydration: {
        icon: 'water_bottle',
        color: '#7CB0C1',
    },
    shelter: {
        icon: 'camping',
        color: '#A48D77',
    },
    sleeping: {
        icon: 'airline_seat_flat',
        color: '#6B77A2',
    },
    tools: {
        icon: 'hardware',
        color: '#848A7A',
    },
    others: {
        icon: 'label_off',
        color: '#BDC1C3',
    },
};

const GEAR_CATEGORY_KEYS: DefaultGearCategory[] = [
    'packs',
    'clothing',
    'shelter',
    'sleeping',
    'electronics',
    'photography',
    'cooking',
    'hydration',
    'tools',
    'accessories',
    'others',
];

// without `others`
const CATEGORY_LIMIT = 14;
const CATEGORY_NAME_MAX_LENGTH = 20;
// a category with more gears can't be deleted: all of them move at once
const CATEGORY_MAX_MOVED_ITEMS = 100;

// one color per category. `others` has its own gray, which can't be picked.
// firestore.rules has the same list, as well as the icons below.
const GEAR_CATEGORY_COLORS: string[] = [
    ...GEAR_CATEGORY_KEYS.filter((key) => key !== 'others').map(
        (key) => GEAR_CATEGORIES[key].color,
    ),
    '#3F8580',
    '#BD5C45',
    '#8E64A8',
    '#87792F',
];

// Icon keys. `utils/category-icon.ts` maps them to the bundled icons.
const GEAR_CATEGORY_ICONS: string[] = [
    'backpack',
    'apparel',
    'camping',
    'airline_seat_flat',
    'devices_other',
    'photo_camera',
    'skillet',
    'water_bottle',
    'hardware',
    'atr',
    'hiking',
    'landscape',
    'forest',
    'downhill_skiing',
    'mountain_flag',
    'snowshoeing',
    'ac_unit',
    'nordic_walking',
    'signpost',
    'ramen_dining',
    'flatware',
    'nights_stay',
    'bug_report',
    'phishing',
    'directions_bike',
    'pets',
    'sunny',
    'rainy',
    'umbrella',
    'flashlight_on',
    'battery_charging_full',
    'headphones',
    'watch',
    'explore',
    'map',
    'medical_services',
    'coffee',
    'local_fire_department',
    'outdoor_grill',
    'steps',
    'checkroom',
    'key',
    'luggage',
    'handyman',
    'radio',
    'eyeglasses',
    'table_restaurant',
    'soap',
    'menu_book',
    // from CONSUMABLE_CATEGORY_ICONS
    'restaurant',
    'rice_bowl',
    'bakery_dining',
    'egg',
    'nutrition',
    'set_meal',
    'kebab_dining',
    'soup_kitchen',
    'cookie',
    'icecream',
    'water_drop',
    'local_drink',
    'emoji_food_beverage',
    'sports_bar',
    'wine_bar',
    'propane_tank',
    'candle',
    'health_and_beauty',
    'clean_hands',
    'dentistry',
    'laundry',
    'pest_control',
    'pill',
    'healing',
    'medical_mask',
];

const isCustomGearCategoryId = (
    value: unknown,
): value is CustomGearCategoryId =>
    typeof value === 'string' && /^c_[A-Za-z0-9]{20}$/.test(value);

/** A category as `firestore.rules` accept it in the saved list */
const isGearCategoryConfig = (value: unknown): value is GearCategoryConfig => {
    if (!value || typeof value !== 'object') return false;
    const { id, name, icon, color, ...rest } = value as Record<string, unknown>;
    const isCustom = isCustomGearCategoryId(id);
    return (
        !Object.keys(rest).length &&
        (isCustom ||
            (id !== 'others' &&
                GEAR_CATEGORY_KEYS.includes(id as DefaultGearCategory))) &&
        // only a default category can be without a name
        (name === undefined
            ? !isCustom
            : typeof name === 'string' &&
              name.length <= CATEGORY_NAME_MAX_LENGTH &&
              !!name.trim()) &&
        GEAR_CATEGORY_ICONS.includes(icon as string) &&
        GEAR_CATEGORY_COLORS.includes(color as string)
    );
};

const getDefaultGearCategories = (): GearCategoryConfig[] =>
    GEAR_CATEGORY_KEYS.flatMap((id) =>
        id === 'others' ? [] : [{ id, ...GEAR_CATEGORIES[id] }],
    );

/**
 * The categories to use for a saved list (of `userMeta` or `tripShare`), in
 * display order and without `others`. A missing list means the default ones, an
 * empty list means none.
 */
const resolveGearCategories = (
    list: GearCategoryConfig[] | null | undefined,
): GearCategoryConfig[] =>
    Array.isArray(list) ? list : getDefaultGearCategories();

/** `undefined` for `others`, a deleted category and an unknown id. */
const findGearCategory = (
    categories: GearCategoryConfig[],
    id: unknown,
): GearCategoryConfig | undefined =>
    categories.find((category) => category.id === id);

export {
    GEAR_CATEGORIES,
    GEAR_CATEGORY_COLORS,
    GEAR_CATEGORY_ICONS,
    GEAR_CATEGORY_KEYS,
    CATEGORY_LIMIT,
    CATEGORY_MAX_MOVED_ITEMS,
    CATEGORY_NAME_MAX_LENGTH,
    findGearCategory,
    getDefaultGearCategories,
    isCustomGearCategoryId,
    isGearCategoryConfig,
    resolveGearCategories,
};
