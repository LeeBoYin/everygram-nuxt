/**
 * iOS only opens the keyboard when a field gets the focus inside the tap, but
 * the field of a page that still has to slide in doesn't exist by then. A
 * temporary field opens the keyboard right away and hands it over as soon as a
 * real field gets the focus. Call it directly in the click handler.
 */
export const keepKeyboardOpen = () => {
    const input = document.createElement('input');
    input.type = 'text';
    input.autocomplete = 'off';
    input.enterKeyHint = 'next';
    input.tabIndex = -1;
    input.setAttribute('aria-hidden', 'true');
    // 16px: iOS zooms in on fields with smaller text
    input.style.cssText =
        'position:fixed;top:0;left:0;width:1px;height:16px;font-size:16px;opacity:0;pointer-events:none';

    const remove = () => {
        clearTimeout(timer);
        input.removeEventListener('blur', onBlur);
        input.remove();
    };
    const onBlur = ({ relatedTarget }: FocusEvent) => {
        // e.g. a closing menu gives the focus back to its button
        const isTaken =
            relatedTarget instanceof HTMLElement &&
            !relatedTarget.matches('input, textarea');
        if (isTaken) input.focus({ preventScroll: true });
        // not right away: iOS closes the keyboard if the field is removed
        // while the focus is still on its way to the next one
        else setTimeout(remove);
    };
    const timer = setTimeout(remove, 2000);
    input.addEventListener('blur', onBlur);

    // an open menu must not notice that the focus leaves it, or it takes it back
    const stop = (event: Event) => event.stopImmediatePropagation();
    window.addEventListener('focusin', stop, true);
    window.addEventListener('focusout', stop, true);
    document.body.append(input);
    input.focus({ preventScroll: true });
    window.removeEventListener('focusin', stop, true);
    window.removeEventListener('focusout', stop, true);
};
