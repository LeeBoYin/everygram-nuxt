import _ from 'lodash';

const MAX_TAGS = 20;

type TaggableItems = Pick<TripShare, 'gears' | 'wornGears' | 'consumables'>;

const isPosition = (value: unknown): value is number =>
    typeof value === 'number' && value >= 0 && value <= 1;

const toTripShareImage = (image: TripPhotoImage): TripPhotoImage =>
    _.pick(image, ['url', 'fileName', 'width', 'height']);

/**
 * tripShare is publicly readable: copies only the fields meant to be seen, and
 * only tags of items in the trip. The rules can't check the tags one by one, so
 * malformed ones are dropped here.
 */
export const toTripSharePhotos = (
    photos: TripPhoto[],
    { gears, wornGears, consumables }: TaggableItems,
): TripSharePhoto[] => {
    const isInTrip = ({ type, itemId }: TripPhotoTag) =>
        type === 'gear'
            ? _.has(gears, [itemId]) || _.has(wornGears, [itemId])
            : type === 'consumable' && _.has(consumables, [itemId]);

    return _.sortBy(photos, ['order', 'id']).map((photo) => ({
        id: photo.id,
        image: toTripShareImage(photo.image),
        thumbnail: toTripShareImage(photo.thumbnail),
        tags: (Array.isArray(photo.tags) ? photo.tags : [])
            .filter(
                (tag) =>
                    typeof tag?.id === 'string' &&
                    typeof tag.itemId === 'string' &&
                    isPosition(tag.x) &&
                    isPosition(tag.y) &&
                    isInTrip(tag),
            )
            .slice(0, MAX_TAGS)
            .map((tag) => _.pick(tag, ['id', 'type', 'itemId', 'x', 'y'])),
    }));
};

/** The tags without the ones of a gear, and the matching `gearIds` */
export const removeGearFromTags = (
    photo: Pick<TripPhoto, 'tags' | 'gearIds'>,
    gearId: string,
): Pick<TripPhoto, 'tags' | 'gearIds'> => ({
    tags: (Array.isArray(photo.tags) ? photo.tags : []).filter(
        (tag) => !(tag?.type === 'gear' && tag.itemId === gearId),
    ),
    gearIds: _.without(photo.gearIds, gearId),
});
