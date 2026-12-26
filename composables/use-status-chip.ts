const DURATION_MS = 1800;
// long enough to notice the button and reach it
export const UNDO_DURATION_MS = 6000;

const isOpen = ref(false);
const message = ref('');
// shown inside the open `FormPanel` instead of at the top of the page
const isInPanel = ref(false);
const undo = shallowRef<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;

/**
 * Confirms that what the user just did worked (saved, copied, removed...)
 * without asking for attention. Use `useAppToast` for failures, being offline,
 * and anything the user has to act on.
 */
export default function useStatusChip() {
    const hideStatus = () => {
        clearTimeout(timer);
        isOpen.value = false;
    };
    const showStatus = (
        text: string,
        /**
         * `undo`: shows a button that takes it back.
         * `isInPanel`: for something done in a panel that stays open.
         */
        options: { undo?: () => void; isInPanel?: boolean } = {},
    ) => {
        clearTimeout(timer);
        message.value = text;
        undo.value = options.undo;
        isInPanel.value = !!options.isInPanel;
        isOpen.value = true;
        timer = setTimeout(
            hideStatus,
            options.undo ? UNDO_DURATION_MS : DURATION_MS,
        );
    };

    return { isOpen, message, undo, isInPanel, showStatus, hideStatus };
}
