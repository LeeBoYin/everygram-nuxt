type ToastOptions = {
    description?: string;
    duration?: number;
    icon?: string;
};

export default function useAppToast() {
    const toast = useToast();

    const successToast = (title: string, options?: ToastOptions) => {
        toast.add({
            color: 'success',
            icon:
                options?.icon ??
                'i-material-symbols-light-check-circle-outline-rounded',
            title,
            description: options?.description,
            duration: options?.duration ?? constants.TOAST_TTL,
        });
    };

    const errorToast = (title: string, options?: ToastOptions) => {
        toast.add({
            color: 'error',
            icon:
                options?.icon ??
                'i-material-symbols-light-error-outline-rounded',
            title,
            description: options?.description,
            duration: options?.duration ?? constants.TOAST_TTL_ERROR,
        });
    };

    /** Something to know about which isn't a result or a failure */
    const infoToast = (title: string) => {
        toast.add({
            color: 'neutral',
            icon: 'i-material-symbols-light-info-outline-rounded',
            title,
            duration: constants.TOAST_TTL_ERROR,
        });
    };

    const offlineToast = () => {
        const { $i18n } = useNuxtApp();
        errorToast($i18n.t('INFO_OFFLINE_BANNER'), {
            icon: 'i-material-symbols-light-wifi-off-rounded',
        });
    };

    /** For an `OfflinePhotoError` */
    const offlinePhotoToast = () => {
        const { $i18n } = useNuxtApp();
        errorToast($i18n.t('ERROR_SAVE_PHOTO_OFFLINE'), {
            icon: 'i-material-symbols-light-wifi-off-rounded',
        });
    };

    return {
        successToast,
        errorToast,
        infoToast,
        offlineToast,
        offlinePhotoToast,
    };
}
