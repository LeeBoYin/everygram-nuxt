// global state of the export of the gear library
const isOpenExportGearsDialog = ref<boolean>(false);

export default function () {
    return {
        isOpenExportGearsDialog,
        /** For the menus with the entry: the dialog then opens with its content */
        preloadExportGearsDialog: () => {
            import('~/components/ExportGearsContent.vue').catch(() => {});
        },
        openExportGearsDialog: () => {
            isOpenExportGearsDialog.value = true;
        },
        closeExportGearsDialog: () => {
            isOpenExportGearsDialog.value = false;
        },
    };
}
