export default function useErrorToast() {
    const toast = useToast();
    const errorToast = (message: string, error?: any) => {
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
