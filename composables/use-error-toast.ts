export default function useErrorToast() {
    const { errorToast: showErrorToast, offlineToast } = useAppToast();
    const errorToast = (message: string, error?: any) => {
        if (import.meta.client && !navigator.onLine) {
            offlineToast();
            return;
        }
        showErrorToast(message);
        console.error('Error:', message, error);
    };
    return {
        errorToast,
    };
}
