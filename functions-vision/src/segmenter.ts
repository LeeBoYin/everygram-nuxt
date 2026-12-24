import './disable-telemetry';
import { join } from 'node:path';
import { InferenceSession, Tensor } from 'onnxruntime-node';
import sharp from 'sharp';
import {
    type Mask,
    type Point,
    type Size,
    getBox,
    getGridSize,
    getOutline,
    getSimilarity,
    hasPoint,
    keepPartAt,
    toMask,
} from './outline';
import { MODEL } from './shapes';

const MODELS_DIR = join(__dirname, '../models');
/** The longest side of the photo for the model */
const INPUT_SIDE = 1024;
const MASK_SIDE = 256;
/** Uploads are up to 1600 x 1600: refuses small files with a huge image */
const MAX_INPUT_PIXELS = 50_000_000;
/** How far the point is moved to see if the mask stays, relative to the longest side */
const NUDGE = 0.012;
const NUDGES: [x: number, y: number][] = [
    [NUDGE, 0],
    [-NUDGE, 0],
    [0, NUDGE],
    [0, -NUDGE],
];
/** A mask with the tag of another item in it is probably too large */
const OTHER_TAG_PENALTY = 0.3;
const OTHER_TAG_SCORE = 0.5;

type Candidate = { mask: Mask; quality: number };

const loadModel = async () => {
    const options: InferenceSession.SessionOptions = {
        executionProviders: ['cpu'],
        intraOpNumThreads: 1, // as many as the function has
        logSeverityLevel: 3,
    };
    const [encoder, decoder] = await Promise.all([
        InferenceSession.create(
            join(MODELS_DIR, 'mobile_sam_image_encoder.onnx'),
            options,
        ),
        InferenceSession.create(
            join(MODELS_DIR, 'sam_mask_decoder_multi.onnx'),
            options,
        ),
    ]);
    return { encoder, decoder };
};
let model: ReturnType<typeof loadModel> | undefined;
/** Stays in memory for the next photos of the instance */
const getModel = () => {
    model ??= loadModel().catch((error) => {
        model = undefined;
        throw error;
    });
    return model;
};

const run = async <Name extends string>(
    session: InferenceSession,
    feeds: Record<string, Tensor>,
    names: Name[],
): Promise<Record<Name, Tensor>> =>
    (await session.run(feeds, names)) as Record<Name, Tensor>;

const toTensor = (values: ArrayLike<number>, dims: number[]) =>
    new Tensor('float32', Float32Array.from(values), dims);

/** Analyses the photo once, then finds the masks at any of its points */
const createMaskFinder = async (image: Buffer) => {
    const { data, info } = await sharp(image, {
        limitInputPixels: MAX_INPUT_PIXELS,
    })
        .rotate()
        .resize(INPUT_SIDE, INPUT_SIDE, { fit: 'inside' })
        .toColorspace('srgb')
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
    const size: Size = { width: info.width, height: info.height };
    const { encoder, decoder } = await getModel();
    const { image_embeddings } = await run(
        encoder,
        { input_image: toTensor(data, [size.height, size.width, 3]) },
        ['image_embeddings'],
    );

    const grid = getGridSize(size);
    // the photo is in the top left corner of a square
    const used: Size = {
        width: (size.width / INPUT_SIDE) * MASK_SIDE,
        height: (size.height / INPUT_SIDE) * MASK_SIDE,
    };
    const findMasks = async (point: Point): Promise<Candidate[]> => {
        const { iou_predictions, low_res_masks } = await run(
            decoder,
            {
                image_embeddings,
                // the second point is padding, which the model needs without a box
                point_coords: toTensor(
                    [point.x * size.width, point.y * size.height, 0, 0],
                    [1, 2, 2],
                ),
                point_labels: toTensor([1, -1], [1, 2]),
                mask_input: toTensor(new Float32Array(MASK_SIDE ** 2), [
                    1,
                    1,
                    MASK_SIDE,
                    MASK_SIDE,
                ]),
                has_mask_input: toTensor([0], [1]),
                orig_im_size: toTensor([size.height, size.width], [2]),
            },
            ['iou_predictions', 'low_res_masks'],
        );
        const qualities = iou_predictions.data as Float32Array;
        const masks = low_res_masks.data as Float32Array;
        // the first mask is for several points, the others are a part of the
        // item, the item, and what it belongs to
        return Array.from(qualities, (quality, i) => ({ quality, i }))
            .slice(1)
            .map(({ quality, i }) => ({
                quality,
                mask: keepPartAt(
                    toMask(
                        {
                            data: masks.subarray(
                                i * MASK_SIDE ** 2,
                                (i + 1) * MASK_SIDE ** 2,
                            ),
                            width: MASK_SIDE,
                            height: MASK_SIDE,
                            used,
                        },
                        grid,
                    ),
                    point,
                ),
            }));
    };
    return { findMasks, grid };
};

/**
 * Finds the item at the point of every tag. The model has 3 answers for a point.
 * Takes the one it is sure of, which stays the same if the point moves a little,
 * and which has no tags of other items in it.
 */
export const findShapes = async (
    image: Buffer,
    tags: TripPhotoTag[],
): Promise<Record<string, TripPhotoShape>> => {
    const { findMasks, grid } = await createMaskFinder(image);
    const longestSide = Math.max(grid.width, grid.height);
    const shapes: Record<string, TripPhotoShape> = {};

    for (const tag of tags) {
        const move = (value: number, offset: number, side: number) =>
            Math.min(Math.max(value + (offset * longestSide) / side, 0), 1);
        const nudged: Candidate[][] = [];
        for (const [x, y] of NUDGES) {
            nudged.push(
                await findMasks({
                    x: move(tag.x, x, grid.width),
                    y: move(tag.y, y, grid.height),
                }),
            );
        }
        const others = tags.filter(
            ({ type, itemId }) => type !== tag.type || itemId !== tag.itemId,
        );

        const rated = (await findMasks(tag)).map(({ mask, quality }) => {
            const similarities = nudged.map((candidates) =>
                Math.max(
                    ...candidates.map((other) =>
                        getSimilarity(mask, other.mask),
                    ),
                ),
            );
            const stability =
                similarities.reduce((sum, value) => sum + value, 0) /
                NUDGES.length;
            const hasOtherTag = others.some((other) => hasPoint(mask, other));
            return {
                mask,
                rating:
                    quality + stability - (hasOtherTag ? OTHER_TAG_PENALTY : 0),
                score:
                    Math.min(Math.max(quality, 0), stability, 1) *
                    (hasOtherTag ? OTHER_TAG_SCORE : 1),
            };
        });
        const best = rated.reduce((a, b) => (b.rating > a.rating ? b : a));
        const box = getBox(best.mask);
        const outline = getOutline(best.mask);
        shapes[tag.id] = {
            x: tag.x,
            y: tag.y,
            score: box && outline ? Math.round(best.score * 1000) / 1000 : 0,
            model: MODEL,
            // Firestore refuses `undefined`
            ...(box && outline && { box, outline }),
        };
    }
    return shapes;
};
