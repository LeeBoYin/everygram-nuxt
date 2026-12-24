import { getCurrentShape, type TagShape } from '~/utils/photo-shapes';

export type ViewerTag = TripPhotoTag & {
    /** Name of the item */
    name: string;
    /** Brand (the name without one) and weight */
    label: string;
    /** Where the item is on the photo, once it is known */
    shape?: TagShape;
};
export type ViewerPhoto = Pick<TripPhoto, 'id' | 'image' | 'thumbnail'> & {
    tags: ViewerTag[];
};
type TaggableItems = {
    gears: Record<string, Gear | undefined>;
    consumables: Record<string, Consumable | undefined>;
};

export default function usePhotoTagLabels() {
    const { formatBrand, formatWeight } = useLangUtils();

    const getLabel = (item: Gear | Consumable) => {
        const brand = 'brand' in item && item.brand && formatBrand(item.brand);
        return `${brand || item.name} · ${formatWeight(+item.weight || 0)}`;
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
            const item =
                tag.type === 'gear'
                    ? items.gears[tag.itemId]
                    : items.consumables[tag.itemId];
            return item
                ? [
                      {
                          ...tag,
                          name: item.name,
                          label: getLabel(item),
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

    return { getLabel, toViewerPhoto, getTaggableItems };
}
