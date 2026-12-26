// also the key for later tours, one per tour
const SEEN_KEY = 'everygram_onboarding_seen';

const isOpen = ref(false);

/** The tour of the main features, shown once per device */
export default function useOnboarding() {
    return {
        isOpen,
        open: () => (isOpen.value = true),
        /** Opens it by itself, only for someone who hasn't closed it yet */
        openOnce: () => {
            try {
                if (localStorage.getItem(SEEN_KEY)) return;
            } catch {
                // blocked storage: it would come back on every visit
                return;
            }
            isOpen.value = true;
        },
        close: () => {
            isOpen.value = false;
            try {
                localStorage.setItem(SEEN_KEY, '1');
            } catch {
                // nothing to remember it with
            }
        },
    };
}
