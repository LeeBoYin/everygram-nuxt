/** The photo itself, blurred and dark, behind a share card */

/** The brightest background on which white and light gray text is readable */
const MAX_LUMINANCE = 0.13;
const MIN_SHADE = 0.3;
// a color gets duller when it is mixed with the ones around it
const SATURATION = 1.3;
/** The opacity of the strongest grains */
const GRAIN = 0.11;
/** In card pixels */
const GRAIN_SIZE = 0.75;
const SMALLEST_WIDTH = 4;
const STEPS = 6;

const toLinear = (channel: number) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
};

/** How much black to put on top, for the brightest of the RGBA pixels */
export const getBackdropShade = (pixels: ArrayLike<number>) => {
    let brightest = 0;
    for (let i = 0; i + 2 < pixels.length; i += 4) {
        brightest = Math.max(
            brightest,
            0.2126 * toLinear(pixels[i]!) +
                0.7152 * toLinear(pixels[i + 1]!) +
                0.0722 * toLinear(pixels[i + 2]!),
        );
    }
    if (brightest <= MAX_LUMINANCE) return MIN_SHADE;
    // a bit more than the gamma curve needs, which is not a pure power
    return Math.max(MIN_SHADE, 1 - (MAX_LUMINANCE / brightest) ** (1 / 2.2));
};

const saturate = (pixels: Uint8ClampedArray) => {
    for (let i = 0; i < pixels.length; i += 4) {
        const [r, g, b] = [pixels[i]!, pixels[i + 1]!, pixels[i + 2]!];
        const gray = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        [r, g, b].forEach((channel, k) => {
            pixels[i + k] = gray + (channel - gray) * SATURATION;
        });
    }
};

/** The same grain every time, so the preview is the file */
const createGrain = (context: CanvasRenderingContext2D) => {
    const size = 256;
    const tile = document.createElement('canvas');
    tile.width = tile.height = size;
    const tileContext = tile.getContext('2d');
    if (!tileContext) throw new Error('Canvas is not supported');
    const pixels = tileContext.createImageData(size, size);
    let seed = 1;
    for (let i = 0; i < pixels.data.length; i += 4) {
        seed = (seed * 16807) % 2147483647;
        const noise = (seed / 2147483647) * 2 - 1;
        pixels.data.fill(noise > 0 ? 255 : 0, i, i + 3);
        pixels.data[i + 3] = Math.abs(noise) * GRAIN * 255;
    }
    tileContext.putImageData(pixels, 0, 0);
    return context.createPattern(tile, 'repeat')!;
};

const resize = (
    source: CanvasImageSource,
    width: number,
    height: number,
    crop?: [number, number, number, number],
) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas is not supported');
    context.imageSmoothingQuality = 'high';
    if (crop) context.drawImage(source, ...crop, 0, 0, width, height);
    else context.drawImage(source, 0, 0, width, height);
    return { canvas, context };
};

/**
 * Made small in steps and large again: Safari has no blur for a canvas.
 */
export const drawBackdrop = (
    context: CanvasRenderingContext2D,
    photo: HTMLImageElement,
    width: number,
    height: number,
) => {
    const { naturalWidth, naturalHeight } = photo;
    // the middle of the photo, in the shape of the card
    const scale = Math.min(naturalWidth / width, naturalHeight / height);
    const [w, h] = [width * scale, height * scale];
    const smallestHeight = Math.round((SMALLEST_WIDTH * height) / width);
    const sizeOf = (step: number) =>
        [SMALLEST_WIDTH * 2 ** step, smallestHeight * 2 ** step] as const;

    let current = resize(photo, ...sizeOf(STEPS), [
        (naturalWidth - w) / 2,
        (naturalHeight - h) / 2,
        w,
        h,
    ]);
    for (let step = STEPS - 1; step >= 0; step--) {
        current = resize(current.canvas, ...sizeOf(step));
    }
    const pixels = current.context.getImageData(0, 0, ...sizeOf(0));
    saturate(pixels.data);
    current.context.putImageData(pixels, 0, 0);
    const shade = getBackdropShade(pixels.data);
    for (let step = 1; step <= STEPS; step++) {
        current = resize(current.canvas, ...sizeOf(step));
    }

    context.save();
    context.imageSmoothingQuality = 'high';
    context.drawImage(current.canvas, 0, 0, width, height);
    context.fillStyle = `rgb(0 0 0 / ${shade})`;
    context.fillRect(0, 0, width, height);
    context.fillStyle = createGrain(context);
    context.scale(GRAIN_SIZE, GRAIN_SIZE);
    context.fillRect(0, 0, width / GRAIN_SIZE, height / GRAIN_SIZE);
    context.restore();
};
