/** Adds a gear created for one trip only to the gear library. */
export default function useAddToGears() {
    const userGearsStore = useUserGearsStore();
    const { t } = useI18n();
    const { successToast } = useAppToast();

    const addToGears = async (gear: Gear) => {
        if (!gear.isForOneTrip) return;
        await userGearsStore.updateGear({
            id: gear.id,
            gearData: { isForOneTrip: false },
        });
        successToast(t('INFO_GEAR_ADDED_TO_GEARS', { gearName: gear.name }));
    };

    return { addToGears };
}
