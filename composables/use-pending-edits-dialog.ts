const isOpen = ref(false);
/** Loads the dialog only when it is needed */
const hasOpened = ref(false);

/** Shows the edits which the server refused, see `usePendingEditsStore` */
export default function usePendingEditsDialog() {
    return {
        isOpen,
        hasOpened,
        open: () => {
            hasOpened.value = true;
            isOpen.value = true;
        },
        close: () => {
            isOpen.value = false;
        },
    };
}
