// global state for archiving gear
const isOpenArchiveGearDialog = ref<boolean>(false);
const archivingGear = ref<Gear | null>(null);

export default function () {
    const userGearsStore = useUserGearsStore();

    const archiveGear = async ({
        gear,
        archiveReason,
        archiveNote,
    }: {
        gear: Gear;
        archiveReason: GearArchiveReason;
        archiveNote: string;
    }) => {
        if (!gear || !archiveReason) {
            throw new Error('Gear and archive reason are required');
        }

        const updateData: EditingGear = {
            isArchived: true,
            archiveReason: archiveReason,
            ...(archiveNote ? { archiveNote } : {}),
        };

        await userGearsStore.updateGear({
            id: gear.id,
            gearData: updateData,
        });
        analyticsUtils.log(constants.ANALYTICS_EVENTS.ARCHIVE_GEAR, {
            archive_reason: archiveReason,
        });
    };

    const unarchiveGear = async (gear: Gear) => {
        const updateData: EditingGear = {
            isArchived: false,
        };

        await userGearsStore.updateGear({
            id: gear.id,
            gearData: updateData,
        });
    };

    return {
        isOpenArchiveGearDialog,
        archivingGear,
        onArchiveGear: (gear: Gear) => {
            archivingGear.value = gear;
            isOpenArchiveGearDialog.value = true;
        },
        onCompleteArchiveGear: () => {
            isOpenArchiveGearDialog.value = false;
            archivingGear.value = null;
        },
        onCancelArchiveGear: () => {
            isOpenArchiveGearDialog.value = false;
            archivingGear.value = null;
        },
        archiveGear,
        unarchiveGear,
    };
}
