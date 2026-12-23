const isOpenGearCardDialog = ref<boolean>(false);
const displayingGear = ref<Gear | null>(null);
// from the opener: the dialog doesn't know the categories of a shared trip
const displayingIcon = ref('');

export default function () {
    return {
        displayingGear,
        displayingIcon,
        isOpenGearCardDialog,
        openGearCardDialog: (gear: Gear, categoryIcon: string) => {
            displayingGear.value = gear;
            displayingIcon.value = categoryIcon;
            isOpenGearCardDialog.value = true;
        },
        closeGearCardDialog: () => {
            displayingGear.value = null;
            isOpenGearCardDialog.value = false;
        },
    };
}
