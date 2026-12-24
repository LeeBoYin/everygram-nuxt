import {
    CONSUMABLE_CATEGORY_COLOR,
    CONSUMABLE_CATEGORY_ICONS,
} from '~/utils/constants/consumable-categories';
import { GEAR_CATEGORY_ICONS } from '~/utils/constants/gear-categories';

export type CategoryKind = 'gear' | 'consumable';

const NEW_GEAR_ICON = 'hiking';

/** What differs between the categories of gears and of consumables. */
export default function useCategoryKind(kind: CategoryKind) {
    const isGear = kind === 'gear';
    const store = isGear
        ? useUserGearCategoriesStore()
        : useUserConsumableCategoriesStore();
    const { getCategoryStyle } = isGear
        ? useGearCategoryList()
        : useConsumableCategoryList();

    return {
        store,
        /** Consumable categories are always gray */
        hasColor: isGear,
        icons: isGear ? GEAR_CATEGORY_ICONS : CONSUMABLE_CATEGORY_ICONS,
        getNewIcon: () =>
            isGear
                ? NEW_GEAR_ICON
                : (CONSUMABLE_CATEGORY_ICONS.find(
                      (icon) =>
                          !store.categories.some(
                              (category) => category.icon === icon,
                          ),
                  ) ?? CONSUMABLE_CATEGORY_ICONS[0]!),
        /** Of a saved category or, without a color, of a consumable one */
        getColor: (color?: string) => color || CONSUMABLE_CATEGORY_COLOR,
        getAvatar: (id?: string) => {
            const { icon, color } = getCategoryStyle(id);
            return { icon, backgroundColor: color };
        },
        /** Text keys which name the items. `num` is the number of them. */
        texts: isGear
            ? {
                  num: 'INFO_CATEGORY_GEAR_NUM',
                  deletedMoved: 'FEEDBACK_CATEGORY_DELETED_MOVED',
                  deleteMove: 'MESSAGE_DELETE_CATEGORY_MOVE',
                  deleteEmpty: 'MESSAGE_DELETE_CATEGORY_EMPTY',
                  tooMany: 'MESSAGE_CATEGORY_TOO_MANY_GEARS',
              }
            : {
                  num: 'INFO_CATEGORY_CONSUMABLE_NUM',
                  deletedMoved: 'FEEDBACK_CONSUMABLE_CATEGORY_DELETED_MOVED',
                  deleteMove: 'MESSAGE_DELETE_CONSUMABLE_CATEGORY_MOVE',
                  deleteEmpty: 'MESSAGE_DELETE_CONSUMABLE_CATEGORY_EMPTY',
                  tooMany: 'MESSAGE_CATEGORY_TOO_MANY_CONSUMABLES',
              },
    };
}
