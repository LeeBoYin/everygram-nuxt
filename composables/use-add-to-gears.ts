/** Adds a gear created for one trip only to the gear library. */
export default function useAddToGears() {
    const userGearsStore = useUserGearsStore();
    const confirm = useConfirmDialog();
    const { t } = useI18n();
    const { successToast } = useAppToast();
    const { errorToast } = useErrorToast();

    /** Asks first, as it can't be undone */
    const addToGears = (gear: Gear) => {
        if (!gear.isForOneTrip) return;
        confirm.require({
            header: t('ACTION_ADD_TO_GEARS'),
            message: t('MESSAGE_CONFIRM_ADD_TO_GEARS', { gearName: gear.name }),
            icon: 'i-material-symbols-light-info-outline-rounded',
            acceptLabel: t('ACTION_ADD_TO_GEARS'),
            accept: async () => {
                try {
                    await userGearsStore.updateGear({
                        id: gear.id,
                        gearData: { isForOneTrip: false },
                    });
                    successToast(
                        t('INFO_GEAR_ADDED_TO_GEARS', { gearName: gear.name }),
                    );
                } catch (error) {
                    errorToast('Failed to add gear to gears', error);
                }
            },
        });
    };

    return { addToGears };
}
