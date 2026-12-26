import { getCurrentShape, type TagShape } from '~/utils/photo-shapes';
import { toSearchText } from '~/utils/search-text';

export type ViewerTag = TripPhotoTag & {
    /** Name of the item */
    name: string;
    /** Empty without one */
    brand: string;
    /** Brand and name */
    title: string;
    /** With its unit */
    weight: string;
    gear?: Gear;
    consumable?: Consumable;
    /** Where the item is on the photo, once it is known */
    shape?: TagShape;
};
export type ViewerPhoto = Pick<TripPhoto, 'id' | 'image' | 'thumbnail'> & {
    tags: ViewerTag[];
};
/** What the share image shows of a tag */
export type ShareTagDetail = {
    name: string;
    /** Empty without one */
    brand: string;
    /** Of one of them */
    weight: number;
    quantity: number;
};
type TaggableItems = {
    gears: Record<string, Gear | undefined>;
    consumables: Record<string, Consumable | undefined>;
};

export default function usePhotoTagLabels() {
    const { formatBrand, formatWeight } = useLangUtils();

    const getDetails = (item: Gear | Consumable) => {
        const { name } = item;
        const brand =
            ('brand' in item && item.brand && formatBrand(item.brand)) || '';
        // some names already start with the brand
        const hasBrand = toSearchText(name).startsWith(toSearchText(brand));
        return {
            name,
            brand,
            title: hasBrand ? name : `${brand} ${name}`,
            weight: formatWeight(+item.weight || 0),
        };
    };

    /** Leaves out the tags of items which are not in `items` */
    const toViewerPhoto = (
        { id, image, thumbnail, tags, shapes }: TripSharePhoto,
        items: TaggableItems,
    ): ViewerPhoto => ({
        id,
        image,
        thumbnail,
        tags: tags.flatMap((tag) => {
            const gear =
                tag.type === 'gear' ? items.gears[tag.itemId] : undefined;
            const consumable =
                tag.type === 'consumable'
                    ? items.consumables[tag.itemId]
                    : undefined;
            const item = gear ?? consumable;
            return item
                ? [
                      {
                          ...tag,
                          ...getDetails(item),
                          gear,
                          consumable,
                          shape: getCurrentShape(tag, shapes),
                      },
                  ]
                : [];
        }),
    });

    /** For the user's own trip, whose gears are in `gearMap` */
    const getTaggableItems = (
        trip: Pick<Trip, 'gears' | 'wornGears' | 'consumables'>,
        gearMap: UserGears,
    ): TaggableItems => ({
        gears: Object.fromEntries(
            Object.keys({ ...trip.gears, ...trip.wornGears }).map((id) => [
                id,
                gearMap[id],
            ]),
        ),
        consumables: trip.consumables ?? {},
    });

    /** By the id of the tag, for a photo of this trip */
    const getShareDetails = (
        tags: ViewerTag[],
        { gears, wornGears, consumables }: Trip,
    ): Record<string, ShareTagDetail> =>
        Object.fromEntries(
            tags.map(({ id, itemId, name, brand, gear, consumable }) => [
                id,
                {
                    name,
                    brand,
                    weight: Number((gear ?? consumable)?.weight) || 0,
                    quantity: gear
                        ? (gears[itemId]?.quantity ?? 0) +
                          (wornGears[itemId]?.quantity ?? 0)
                        : (consumable?.quantity ?? 1),
                },
            ]),
        );

    return { toViewerPhoto, getTaggableItems, getShareDetails };
}
