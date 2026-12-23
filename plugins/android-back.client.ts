/** Not in the DOM types of TypeScript yet. */
interface CloseWatcher extends EventTarget {
    destroy: () => void;
}
type CloseWatcherWindow = Window & { CloseWatcher?: new () => CloseWatcher };

// Every menu, sheet and dialog of Nuxt UI (reka-ui). Left out: tooltips, which
// aren't worth a press, and a `FormPanel` with its own URL, as going back
// already closes it.
const OPEN_LAYERS =
    '[data-dismissable-layer]:not([data-state="closed"], .form-panel--linked, :has([role="tooltip"]))';
// The options of a text field, see `useFieldList`
const OPEN_FIELD_LIST = 'input[role="combobox"][aria-expanded="true"]';
const ESCAPE_KEY_MS = 500;

/**
 * The back button (or gesture) of Android closes the top menu, sheet or dialog
 * instead of leaving the page. It does what the Escape key does, so each of
 * them decides as usual whether and how it closes.
 *
 * Browsers without `CloseWatcher` (Safari) and devices with a mouse keep their
 * own behavior.
 */
export default defineNuxtPlugin((nuxtApp) => {
    const { CloseWatcher } = window as CloseWatcherWindow;
    if (!CloseWatcher || !window.matchMedia('(pointer: coarse)').matches) {
        return;
    }

    let watcher: CloseWatcher | undefined;
    let lastEscapeKey = -Infinity;

    // One watcher for all layers: browsers may close several watchers at once
    // when they were created without a tap in between.
    const update = () => {
        const isAnyOpen = !!document.querySelector(
            `${OPEN_LAYERS}, ${OPEN_FIELD_LIST}`,
        );
        if (!isAnyOpen) {
            watcher?.destroy();
            watcher = undefined;
        } else if (!watcher) {
            watcher = new CloseWatcher();
            watcher.addEventListener('close', onClose);
        }
    };

    const onClose = async () => {
        watcher = undefined; // can only be used once
        // A real Escape key (keyboard of a tablet) already closed the top layer
        if (performance.now() - lastEscapeKey > ESCAPE_KEY_MS) {
            const target =
                document.querySelector(OPEN_FIELD_LIST) ?? document.body;
            target.dispatchEvent(
                new KeyboardEvent('keydown', {
                    key: 'Escape',
                    code: 'Escape',
                    bubbles: true,
                    cancelable: true,
                }),
            );
        }
        await nextTick();
        update(); // for the layer below, or the same one if it stayed open
    };

    window.addEventListener(
        'keydown',
        (event) => {
            if (event.isTrusted && event.key === 'Escape') {
                lastEscapeKey = performance.now();
            }
        },
        { capture: true },
    );

    nuxtApp.hook('app:mounted', () => {
        new MutationObserver(update).observe(document.body, {
            subtree: true,
            childList: true,
            attributeFilter: ['data-state', 'aria-expanded'],
        });
        update();
    });
});
