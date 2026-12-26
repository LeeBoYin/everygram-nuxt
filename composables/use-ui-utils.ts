export default function () {
    const i18n = useI18n();
    const confirm = useConfirmDialog();
    const { showStatus } = useStatusChip();
    const { errorToast } = useErrorToast();

    return {
        confirmDeleteDialog: ({
            message,
            header,
            toastSummary,
            onAccept,
        }: {
            message: string;
            header: string;
            /** Left out if `onAccept` tells the user itself */
            toastSummary?: string;
            /** `false`: it failed, and has said so itself */
            onAccept: () => unknown;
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
                    const isDone = (await onAccept()) !== false;
                    if (isDone && toastSummary) showStatus(toastSummary);
                },
            });
        },
        /** For an item of a trip which is tagged on photos */
        confirmRemoveTaggedItem: ({
            name,
            count,
            onAccept,
        }: {
            name: string;
            count: number;
            onAccept: () => Promise<unknown>;
        }) => {
            confirm.require({
                message: i18n.t(
                    'MESSAGE_CONFIRM_REMOVE_TAGGED_ITEM',
                    { name, count },
                    count,
                ),
                header: i18n.t('ACTION_REMOVE_FROM_TRIP'),
                icon: 'i-material-symbols-light-sell-outline',
                acceptColor: 'error',
                acceptVariant: 'outline',
                acceptLabel: i18n.t('ACTION_REMOVE'),
                accept: async () => {
                    try {
                        await onAccept();
                    } catch (error) {
                        errorToast(i18n.t('ERROR_SAVE_GEAR'), error);
                    }
                },
            });
        },
    };
}
