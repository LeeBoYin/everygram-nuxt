export default function () {
    const i18n = useI18n();
    const confirm = useConfirmDialog();
    const toast = useToast();

    return {
        confirmDeleteDialog: ({
            message,
            header,
            toastSummary,
            onAccept,
        }: {
            message: string;
            header: string;
            toastSummary: string;
            onAccept: () => void;
        }) => {
            confirm.require({
                message,
                header,
                icon: 'i-material-symbols-light-warning-outline-rounded',
                acceptColor: 'error',
                acceptVariant: 'outline',
                rejectLabel: i18n.t('ACTION_CANCEL'),
                acceptLabel: i18n.t('ACTION_DELETE'),
                accept: async () => {
                    await onAccept();
                    toast.add({
                        color: 'neutral',
                        title: toastSummary,
                        duration: constants.TOAST_TTL,
                    });
                },
            });
        },
    };
}
