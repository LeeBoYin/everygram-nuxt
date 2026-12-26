export const useDeleteGear = () => {
    const i18n = useI18n();
    const userGearsStore = useUserGearsStore();
    const { confirmDeleteDialog } = useUiUtils();
    const { deleteWithUndo } = useGearDeletion();
    const { offlineToast } = useAppToast();

    const onDeleteGear = async (gear: Gear) => {
        await userGearsStore.deleteGear(gear.id);
        analyticsUtils.log(constants.ANALYTICS_EVENTS.DELETE_GEAR);
    };

    const confirmDeleteGear = (gear: Gear) => {
        if (!navigator.onLine) return offlineToast();
        confirmDeleteDialog({
            message: i18n.t('MESSAGE_CONFIRM_DELETE_GEAR', {
                gearName: gear.name,
            }),
            header: i18n.t('ACTION_DELETE_GEAR'),
            onAccept: () =>
                deleteWithUndo(gear, {
                    message: i18n.t('FEEDBACK_GEAR_DELETED'),
                    onDelete: () => onDeleteGear(gear),
                }),
        });
    };

    return {
        confirmDeleteGear,
    };
};
