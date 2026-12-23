/** A dialog, menu or list of options is open on top of the page or a panel. */
export const isOverlayOpen = () =>
    !!document.querySelector(
        '[role="dialog"][data-state="open"]:not(.form-panel), [role="alertdialog"][data-state="open"], [role="menu"], [role="listbox"][data-state="open"]',
    );
