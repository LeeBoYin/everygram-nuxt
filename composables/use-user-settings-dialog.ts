// gloabl state for user settings dialog
const isOpenUserSettingsDialog = ref<boolean>(false);
/** Loads the dialog only when it is needed */
const hasOpened = ref(false);

export default function () {
    return {
        isOpenUserSettingsDialog,
        hasOpened,
        openUserSettingsDialog: () => {
            hasOpened.value = true;
            isOpenUserSettingsDialog.value = true;
        },
        closeUserSettingsDialog: () => {
            isOpenUserSettingsDialog.value = false;
        },
    };
}
