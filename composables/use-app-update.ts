const PROMPT_DURATION_MS = 15_000;

const isUpdateReady = ref(false);
const isPromptOpen = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;

/**
 * Tells that a newer version of the app was released. Ignoring it is fine: Nuxt
 * loads the new version at the next change of the page.
 */
export default function useAppUpdate() {
    /** Shown for a while only, it covers the header on phones. */
    const showUpdatePrompt = () => {
        isUpdateReady.value = true;
        isPromptOpen.value = true;
        clearTimeout(timer);
        timer = setTimeout(() => {
            isPromptOpen.value = false;
        }, PROMPT_DURATION_MS);
    };

    // a form with unsaved content asks first, see `useUnsavedGuard`
    const applyUpdate = () => window.location.reload();

    return { isUpdateReady, isPromptOpen, showUpdatePrompt, applyUpdate };
}
