let cachedWebpSupport: boolean | null = null;
const supportsWebpEncoding = (): boolean => {
    if (cachedWebpSupport !== null) return cachedWebpSupport;
    if (!import.meta.client) return false;
    try {
        const canvas = document.createElement('canvas');
        canvas.width = 1;
        canvas.height = 1;
        cachedWebpSupport = canvas
            .toDataURL('image/webp')
            .startsWith('data:image/webp');
    } catch {
        cachedWebpSupport = false;
    }
    return cachedWebpSupport;
};

const encodedImages = new WeakSet<Blob>();
/** The image was made by `encodeImage`: it has no EXIF or GPS data */
export const isEncodedImage = (file: Blob) => encodedImages.has(file);

/**
 * Always encodes again, which also removes EXIF and GPS data. Rejects rather
 * than returning the original.
 */
export const encodeImage = async (
    file: File | Blob,
    options?: PhotoCompressorOptions,
) => {
    // only loaded for the first photo
    const { default: Compressor } = await import('compressorjs');
    return new Promise<Blob>((resolve, reject) => {
        new Compressor(file, {
            ...options,
            mimeType: supportsWebpEncoding() ? 'image/webp' : 'image/jpeg',
            convertSize: 0, // always re-encode through canvas to strip EXIF/GPS
            strict: false, // would return the original if it is smaller
            checkOrientation: true,
            retainExif: false,
            quality: constants.LIMIT.jpgQuality,
            // the original comes back if the browser could not encode it
            success: (result) => {
                if (result === file) {
                    reject(new Error('Failed to encode the image'));
                    return;
                }
                encodedImages.add(result);
                resolve(result);
            },
            error: reject,
        });
    });
};

/** Rejects if the browser can't show the image */
export const getImageSize = async (file: Blob) => {
    const url = URL.createObjectURL(file);
    try {
        const image = new Image();
        image.src = url;
        await image.decode();
        return { width: image.naturalWidth, height: image.naturalHeight };
    } finally {
        URL.revokeObjectURL(url);
    }
};
