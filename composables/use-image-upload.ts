import { encodeImage } from '~/utils/image-encoding';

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
        try {
            isCompressing.value = true;
            const isImageSupported = await fileUtils.supportsImage(
                selectedFilePath.value,
            );
            if (!isImageSupported) {
                errorToast(i18n.t('ERROR_IMAGE_FORMAT_NOT_SUPPORTED'));
                return;
            }
            compressedFile.value = await encodeImage(file, options).catch(
                (error) => {
                    errorToast(error.message);
                    return file;
                },
            );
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
