import Compressor from 'compressorjs';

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

export default function (
    options?: PhotoCompressorOptions & {
        onFileSelected?: (params: { file: File; filePath: string }) => void;
        onFileRemoved?: () => void;
        onFileCompressed?: (file: Blob) => void;
    },
) {
    const {
        selectedFile,
        selectedFilePath,
        isHovering,
        onDragOver,
        onDragLeave,
        onDrop,
        fileInput,
        openFilePicker,
        onFileChange,
        onRemoveFile,
    } = useLocalFileUpload({
        onFileSelected: options?.onFileSelected,
        onFileRemoved: options?.onFileRemoved,
    });
    const compressedFile = ref<Blob | null>(null);
    const isCompressing = ref(false);
    const toast = useToast();
    const i18n = useI18n();
    const { errorToast } = useErrorToast();

    watch(selectedFile, (file) => {
        if (file) {
            compressImage(file);
        }
    });

    const compressImage = async (file: File) => {
        if (!file) {
            return;
        }
        const isImageSupported = await fileUtils.supportsImage(
            selectedFilePath.value,
        );
        if (!isImageSupported) {
            errorToast('image format is not supported');
            toast.add({
                color: 'error',
                title: i18n.t('ERROR_IMAGE_FORMAT_NOT_SUPPORTED'),
                duration: constants.TOAST_TTL,
            });
            return;
        }
        try {
            isCompressing.value = true;
            compressedFile.value = await new Promise<Blob>((resolve) => {
                new Compressor(file, {
                    ...options,
                    mimeType: supportsWebpEncoding()
                        ? 'image/webp'
                        : 'image/jpeg',
                    convertSize: 0, // always re-encode through canvas to strip EXIF/GPS
                    checkOrientation: true,
                    retainExif: false,
                    quality: constants.LIMIT.jpgQuality,
                    success: (result) => {
                        resolve(result);
                    },
                    error: (error) => {
                        errorToast(error.message);
                        resolve(file);
                    },
                });
            });
            options?.onFileCompressed?.(compressedFile.value);
        } catch (error) {
            errorToast('Failed to compress image', error);
        } finally {
            isCompressing.value = false;
        }
    };

    return {
        fileInput,
        selectedFile,
        selectedFilePath,
        compressedFile,
        isCompressing,
        openFilePicker,
        onFileChange,
        onRemoveFile,
        isHovering,
        onDragOver,
        onDragLeave,
        onDrop,
    };
}
