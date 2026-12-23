/** Open state of the list of a field, which opens and closes with its focus. */
export default function useFieldList(isSheet: () => boolean) {
    const isOpen = ref(false);
    let timer: ReturnType<typeof setTimeout> | undefined;

    const open = () => {
        clearTimeout(timer);
        isOpen.value = true;
    };
    const close = () => {
        clearTimeout(timer);
        isOpen.value = false;
    };
    const closeOnBlur = (event: FocusEvent) => {
        if (!isSheet() || event.relatedTarget) {
            close();
            return;
        }
        // Closing the sheet makes room for the form. Wait until the tap is
        // handled, or it lands on something else.
        clearTimeout(timer);
        timer = setTimeout(close, 200);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
        if (!isOpen.value) return;
        event.stopPropagation(); // close the list only
        close();
    };
    onBeforeUnmount(() => clearTimeout(timer));

    return { isOpen, open, close, closeOnBlur, closeOnEscape };
}
