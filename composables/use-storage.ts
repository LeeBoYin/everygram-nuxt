import {
    getStorage,
    ref as storageRef,
    uploadBytes,
    getDownloadURL,
} from 'firebase/storage';

export default function () {
    const storage = getStorage();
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
            const fileRef = storageRef(storage, `${path}/${_fileName}`);
            const snapshot = await uploadBytes(
                fileRef,
                file,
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
