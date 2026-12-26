// only for where there is no Clipboard API, e.g. a dev server over http
const copyBySelection = (text: string) => {
    const el = document.createElement('textarea');
    el.value = text;
    // a dialog or popover closes, or takes the focus back, when it goes outside
    const container =
        document.activeElement?.closest('[role="dialog"]') ?? document.body;
    container.appendChild(el);
    el.select();
    document.execCommand('copy');
    el.remove();
};

/** Call it directly in the click handler */
const copyToClipboard = (text: string) => {
    if (!navigator.clipboard) return copyBySelection(text);
    navigator.clipboard.writeText(text).catch(() => copyBySelection(text));
};

export default {
    copyToClipboard,
};
