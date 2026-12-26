/** Asks first if changes would be lost, as the data on the device is removed. */
export default function useSignOut() {
    const { t } = useI18n();
    const confirm = useConfirmDialog();
    const userStore = useUserStore();
    const pendingEditsStore = usePendingEditsStore();

    const { finishDeletions } = useUserGearsStore();

    const signOut = async () => {
        await finishDeletions();
        if (
            !pendingEditsStore.failedEdits.length &&
            !(await hasUnsavedLocalData())
        ) {
            return userStore.signOutUser();
        }
        confirm.require({
            header: t('TITLE_UNSAVED_SIGN_OUT'),
            message: t('MESSAGE_CONFIRM_UNSAVED_SIGN_OUT'),
            icon: 'i-material-symbols-light-warning-outline-rounded',
            acceptColor: 'error',
            acceptVariant: 'outline',
            acceptLabel: t('ACTION_SIGN_OUT_ANYWAY'),
            rejectLabel: t('ACTION_CANCEL'),
            accept: () => userStore.signOutUser(),
        });
    };
    return { signOut };
}
