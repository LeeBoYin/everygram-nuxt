/**
 * Asks before leaving a form with unsaved content: in-app navigation, browser
 * back, and closing or reloading the tab (the browser's own prompt).
 */
export default function useUnsavedGuard({
    isActive,
    isDirty,
    onDiscard,
    beforeCheck,
    isUnloadUnsafe = isDirty,
}: {
    /** Whether the form is open: leaves the focus of the page alone if not */
    isActive: () => boolean;
    isDirty: () => boolean;
    onDiscard?: () => unknown;
    /** Can still save something, before `isDirty` is asked */
    beforeCheck?: () => Promise<unknown>;
    /** For closing the tab, when it differs from `isDirty` */
    isUnloadUnsafe?: () => boolean;
}) {
    const router = useRouter();
    const { t } = useI18n();
    const confirm = useConfirmDialog();
    let isLeaving = false;

    /** Runs `leave` now, or after the user agrees to discard the content. */
    const confirmLeave = async (leave: () => unknown) => {
        // number fields only commit what was typed on blur
        (document.activeElement as HTMLElement | null)?.blur?.();
        if (beforeCheck) await beforeCheck();
        if (!isDirty()) {
            leave();
            return;
        }
        confirm.require({
            header: t('TITLE_UNSAVED_CHANGES'),
            message: t('MESSAGE_UNSAVED_CHANGES'),
            icon: 'i-material-symbols-light-warning-outline-rounded',
            acceptColor: 'error',
            acceptVariant: 'outline',
            acceptLabel: t('ACTION_DISCARD'),
            rejectLabel: t('ACTION_KEEP_EDITING'),
            accept: async () => {
                isLeaving = true;
                try {
                    onDiscard?.();
                    await leave();
                } finally {
                    isLeaving = false;
                }
            },
        });
    };

    const removeGuard = router.beforeEach(async (to, from) => {
        if (isLeaving || !isActive()) return;
        (document.activeElement as HTMLElement | null)?.blur?.();
        if (beforeCheck) await beforeCheck();
        if (!isDirty()) return;
        confirmLeave(() => {
            // going back stays going back, so the history doesn't grow
            if (router.options.history.state.back === to.fullPath) {
                return goBack(router);
            }
            // the same page: only the panel in the query changes
            return to.path === from.path
                ? router.replace(to.fullPath)
                : router.push(to.fullPath);
        });
        return false;
    });

    const onBeforeUnload = (event: BeforeUnloadEvent) => {
        if (isUnloadUnsafe()) event.preventDefault();
    };
    onMounted(() => window.addEventListener('beforeunload', onBeforeUnload));
    onBeforeUnmount(() => {
        removeGuard();
        window.removeEventListener('beforeunload', onBeforeUnload);
    });

    return { confirmLeave };
}
