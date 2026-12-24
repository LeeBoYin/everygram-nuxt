const CONSUMABLE_CATEGORIES: Record<DefaultConsumableCategory, CategoryData> = {
    food: {
        icon: 'restaurant',
        color: '#A7A4A2',
    },
    drinks: {
        icon: 'water_drop',
        color: '#A7A4A2',
    },
    fuel: {
        icon: 'local_fire_department',
        color: '#A7A4A2',
    },
    cosmetics: {
        icon: 'health_and_beauty',
        color: '#A7A4A2',
    },
    sanitary: {
        icon: 'clean_hands',
        color: '#A7A4A2',
    },
    medical: {
        icon: 'medical_services',
        color: '#A7A4A2',
    },
    others: {
        icon: 'label_off',
        color: '#BBBBBB',
    },
};

const CONSUMABLE_CATEGORY_KEYS: DefaultConsumableCategory[] = [
    'food',
    'drinks',
    'fuel',
    'cosmetics',
    'sanitary',
    'medical',
    'others',
];

// Icon keys. `utils/category-icon.ts` maps them to the bundled icons, and
// firestore.rules has the same list.
const CONSUMABLE_CATEGORY_ICONS: string[] = [
    // food
    'restaurant',
    'rice_bowl',
    'ramen_dining',
    'bakery_dining',
    'egg',
    'nutrition',
    'set_meal',
    'kebab_dining',
    'soup_kitchen',
    'cookie',
    'icecream',
    // drinks
    'water_drop',
    'local_drink',
    'coffee',
    'emoji_food_beverage',
    'sports_bar',
    'wine_bar',
    // fuel and power
    'local_fire_department',
    'propane_tank',
    'candle',
    'battery_charging_full_outline',
    // cleaning and care
    'health_and_beauty',
    'clean_hands',
    'dentistry',
    'laundry',
    'sunny',
    'pest_control',
    // medical
    'medical_services',
    'pill',
    'healing',
    'medical_mask',
];

// all of them are gray, or they would mix up with the gears of a trip
const CONSUMABLE_CATEGORY_COLOR = CONSUMABLE_CATEGORIES.food.color;

/** Like `resolveGearCategories` */
const resolveConsumableCategories = (
    list: ConsumableCategoryConfig[] | null | undefined,
): ConsumableCategoryConfig[] =>
    Array.isArray(list)
        ? list
        : CONSUMABLE_CATEGORY_KEYS.flatMap((id) =>
              id === 'others'
                  ? []
                  : [{ id, icon: CONSUMABLE_CATEGORIES[id].icon }],
          );

export {
    CONSUMABLE_CATEGORIES,
    CONSUMABLE_CATEGORY_COLOR,
    CONSUMABLE_CATEGORY_ICONS,
    CONSUMABLE_CATEGORY_KEYS,
    resolveConsumableCategories,
};
