import { getStorage } from 'firebase-admin/storage';

export const GEAR_THUMBNAIL_SIZES: ThumbnailOption[] = [
    { width: 128, height: 128, name: 'xs' },
    { width: 360, height: 360, name: 'sm' },
    { width: 720, height: 720, name: 'md' },
];

export const TRIP_THUMBNAIL_SIZES: ThumbnailOption[] = [
    { width: 320, height: 180, name: 'xs' },
    { width: 640, height: 360, name: 'sm' },
    { width: 1280, height: 720, name: 'md' },
];

export const generateThumbnails = async ({
    imagePath,
    targetPath,
    sizes,
}: {
    imagePath: string;
    targetPath: string;
    sizes: ThumbnailOption[];
}): Promise<Partial<Record<ThumbnailSize, StorageFile>> | undefined> => {
    // loaded on use: every function loads this file when it starts
    const { default: sharp } = await import('sharp');
    const bucket = getStorage().bucket();

    // Process entirely in memory so concurrent Cloud Functions v2 invocations
    // never overwrite each other's `/tmp` files or leak temp files on error.
    const [sourceBuffer] = await bucket.file(imagePath).download();

    const generatedThumbnails: Partial<Record<ThumbnailSize, StorageFile>> = {};

    await Promise.all(
        sizes.map(async (size) => {
            const thumbFileName = size.name;
            const thumbBuffer = await sharp(sourceBuffer)
                .resize(size.width, size.height, {
                    fit: 'cover',
                })
                .jpeg()
                .toBuffer();

            const thumbFile = bucket.file(`${targetPath}/${thumbFileName}`);
            await thumbFile.save(thumbBuffer, {
                metadata: { contentType: 'image/jpeg' },
            });

            // get download url of thumbFile
            const [thumbFileUrl] = await thumbFile.getSignedUrl({
                action: 'read',
                expires: '01-01-2500',
            });

            generatedThumbnails[thumbFileName] = {
                fileName: thumbFileName,
                url: thumbFileUrl,
            };
        }),
    );

    return generatedThumbnails;
};

/** Deletes the files made by `generateThumbnails`, but not the source image. */
export const deleteThumbnails = (targetPath: string) =>
    getStorage()
        .bucket()
        .deleteFiles({ prefix: `${targetPath}/` });
