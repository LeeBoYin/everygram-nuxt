const TABBABLE =
    'input:not([type="file"]), textarea, button, a[href], [tabindex="0"]';

/**
 * Opens the list or calendar of a field when it is reached with Tab. Pressing
 * Tab again closes it and goes on, as the options are outside of the form.
 */
export default function useOpenOnTab(
    isOpen: Ref<boolean>,
    isEnabled: () => boolean,
) {
    let isTabPressed = false;
    let trigger: HTMLElement | undefined;
    let direction: 1 | -1 | undefined;

    const onFocus = (event: FocusEvent) => {
        trigger = event.target as HTMLElement;
        if (isEnabled() && isTabPressed) isOpen.value = true;
    };
    const onKeydown = (event: KeyboardEvent) => {
        isTabPressed = event.key === 'Tab';
        if (!isTabPressed || !isEnabled()) return;
        if (!isOpen.value && !direction) return;
        event.preventDefault();
        event.stopPropagation();
        if (direction) return; // still closing
        direction = event.shiftKey ? -1 : 1;
        isOpen.value = false;
    };
    const onPointerdown = () => {
        isTabPressed = false;
    };
    onMounted(() => {
        window.addEventListener('keydown', onKeydown, true);
        window.addEventListener('pointerdown', onPointerdown, true);
    });
    onBeforeUnmount(() => {
        window.removeEventListener('keydown', onKeydown, true);
        window.removeEventListener('pointerdown', onPointerdown, true);
    });

    /** Instead of focusing the field again */
    const onCloseAutoFocus = (event: Event) => {
        if (!direction || !trigger) return;
        const fields = [
            ...(trigger
                .closest('.form-panel')
                ?.querySelectorAll<HTMLElement>(TABBABLE) ?? []),
        ].filter(
            (element) =>
                element.tabIndex >= 0 &&
                !element.matches(':disabled') &&
                element.checkVisibility(),
        );
        const next = fields[fields.indexOf(trigger) + direction];
        direction = undefined;
        if (!next) return;
        event.preventDefault();
        next.focus();
    };

    return { onFocus, onCloseAutoFocus };
}
