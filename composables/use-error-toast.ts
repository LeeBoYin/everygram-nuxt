export default function useErrorToast() {
    const toast = useToast();
    const errorToast = (message: string, error?: any) => {
        if (import.meta.client && !navigator.onLine) {
            const { $i18n } = useNuxtApp();
            toast.add({
                color: 'error',
                icon: 'i-material-symbols-light-wifi-off-rounded',
                title: $i18n.t('INFO_OFFLINE_BANNER'),
                duration: constants.TOAST_TTL_ERROR,
            });
            return;
        }
        toast.add({
            color: 'error',
            title: message,
            duration: constants.TOAST_TTL_ERROR,
        });
        console.error('Error:', message, error);
    };
    return {
        errorToast,
    };
}
