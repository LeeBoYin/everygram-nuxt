import { encodeImage, isEncodedImage } from '~/utils/image-encoding';

export default function () {
    const isUploading = ref(false);
    const { errorToast } = useErrorToast();
    const uploadFile = async ({
        file,
        path,
        fileName,
        silent,
        isImmutable,
    }: {
        file: File | Blob;
        path: string;
        fileName?: string;
        silent?: boolean; // the caller shows the error
        isImmutable?: boolean; // never written again: browsers keep it
    }) => {
        try {
            const _fileName = fileName || crypto.randomUUID();
            isUploading.value = true;
            // never the original of a photo, which can contain where it was taken
            const image = isEncodedImage(file) ? file : await encodeImage(file);
            const {
                getStorage,
                ref: storageRef,
                uploadBytes,
                getDownloadURL,
            } = await import('firebase/storage');
            await startAppCheck();
            const fileRef = storageRef(getStorage(), `${path}/${_fileName}`);
            const snapshot = await uploadBytes(
                fileRef,
                image,
                isImmutable
                    ? { cacheControl: 'public, max-age=31536000, immutable' }
                    : undefined,
            );
            const downloadUrl = await getDownloadURL(snapshot.ref);
            return {
                fileName: _fileName,
                downloadUrl,
            };
        } catch (error) {
            if (silent) {
                console.error('Failed to upload file', error);
            } else {
                errorToast('Failed to upload file', error);
            }
        } finally {
            isUploading.value = false;
        }
    };

    return {
        isUploading,
        uploadFile,
    };
}
