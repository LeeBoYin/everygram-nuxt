export const useDeleteGear = () => {
    const i18n = useI18n();
    const userGearsStore = useUserGearsStore();
    const { confirmDeleteDialog } = useUiUtils();
    const { errorToast } = useErrorToast();
    const { offlineToast } = useAppToast();

    const onDeleteGear = async (gear: Gear) => {
        try {
            await userGearsStore.deleteGear(gear.id);
            analyticsUtils.log(constants.ANALYTICS_EVENTS.DELETE_GEAR);
        } catch (error) {
            errorToast('Failed to delete gear', error);
            return false;
        }
    };

    const confirmDeleteGear = (gear: Gear) => {
        if (!navigator.onLine) return offlineToast();
        confirmDeleteDialog({
            message: i18n.t('MESSAGE_CONFIRM_DELETE_GEAR', {
                gearName: gear.name,
            }),
            header: i18n.t('ACTION_DELETE_GEAR'),
            toastSummary: i18n.t('FEEDBACK_GEAR_DELETED'),
            onAccept: async () => {
                return onDeleteGear(gear);
            },
        });
    };

    return {
        confirmDeleteGear,
    };
};
