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

    /**
     * For a list floating below its field: twice `usualHeight` (px) as far as
     * there is room, never less than it.
     */
    const getMaxHeight = (field: HTMLElement, usualHeight: number) => {
        // a scrolling parent, e.g. the body of a dialog, cuts the list off
        let edge = window.innerHeight;
        for (let el = field.parentElement; el; el = el.parentElement) {
            if (/auto|scroll/.test(getComputedStyle(el).overflowY)) {
                edge = Math.min(edge, el.getBoundingClientRect().bottom);
            }
        }
        // the gap between the field and the list, and below the list
        const room = edge - field.getBoundingClientRect().bottom - 22;
        return `${Math.max(usualHeight, Math.min(usualHeight * 2, room))}px`;
    };

    return { isOpen, open, close, closeOnBlur, closeOnEscape, getMaxHeight };
}
