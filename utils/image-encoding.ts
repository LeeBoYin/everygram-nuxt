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

/** Always encodes again, which also removes EXIF and GPS data. */
export const encodeImage = async (
    file: File | Blob,
    options?: PhotoCompressorOptions & { strict?: boolean },
) => {
    // only loaded for the first photo
    const { default: Compressor } = await import('compressorjs');
    return new Promise<Blob>((resolve, reject) => {
        new Compressor(file, {
            ...options,
            mimeType: supportsWebpEncoding() ? 'image/webp' : 'image/jpeg',
            convertSize: 0, // always re-encode through canvas to strip EXIF/GPS
            checkOrientation: true,
            retainExif: false,
            quality: constants.LIMIT.jpgQuality,
            success: resolve,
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
