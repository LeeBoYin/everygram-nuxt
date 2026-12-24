// global state of the export of the gear library
const isOpenExportGearsDialog = ref<boolean>(false);

export default function () {
    return {
        isOpenExportGearsDialog,
        openExportGearsDialog: () => {
            isOpenExportGearsDialog.value = true;
        },
        closeExportGearsDialog: () => {
            isOpenExportGearsDialog.value = false;
        },
    };
}
