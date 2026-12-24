// Which shapes of a photo are missing or outdated. No imports, so the unit tests
// can load it directly.

/** Change it with the model or its use: older shapes are then computed again */
export const MODEL = 'mobile-sam-1';

const MAX_TAGS = 20;
// used as a key of a map: `__name__` is reserved by Firestore
const TAG_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;

type Shapes = Record<string, TripPhotoShape>;

const isPosition = (value: unknown): value is number =>
    typeof value === 'number' && value >= 0 && value <= 1;

/**
 * The rules can't check the tags one by one: leaves out malformed ones, and
 * repeated ids, whose shapes would replace each other forever.
 */
export const getValidTags = (photo: Partial<TripPhoto>): TripPhotoTag[] =>
    (Array.isArray(photo.tags) ? photo.tags : [])
        .filter(
            (tag, i, tags) =>
                typeof tag?.id === 'string' &&
                TAG_ID_PATTERN.test(tag.id) &&
                isPosition(tag.x) &&
                isPosition(tag.y) &&
                tags.findIndex((other) => other?.id === tag.id) === i,
        )
        .slice(0, MAX_TAGS);

/** A moved tag no longer matches its shape */
const isCurrent = (tag: TripPhotoTag, shape: TripPhotoShape | undefined) =>
    shape?.model === MODEL && shape.x === tag.x && shape.y === tag.y;

export const hasMissingShapes = (photo: Partial<TripPhoto>): boolean =>
    getValidTags(photo).some((tag) => !isCurrent(tag, photo.shapes?.[tag.id]));

/** The shapes that match the tags, the first of `sources` wins */
export const pickCurrentShapes = (
    photo: Partial<TripPhoto>,
    ...sources: (Shapes | undefined)[]
): Shapes =>
    Object.fromEntries(
        getValidTags(photo).flatMap((tag) => {
            const shape = sources
                .map((shapes) => shapes?.[tag.id])
                .find((candidate) => isCurrent(tag, candidate));
            return shape ? [[tag.id, shape]] : [];
        }),
    );

/** Tags were removed or moved, and their shapes are still there */
export const hasOutdatedShapes = (photo: Partial<TripPhoto>): boolean =>
    Object.keys(photo.shapes ?? {}).length !==
    Object.keys(pickCurrentShapes(photo, photo.shapes)).length;
