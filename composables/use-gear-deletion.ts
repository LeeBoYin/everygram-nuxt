/** Deletes a gear, with a button to take it back for a moment */
export default function useGearDeletion() {
    const { t } = useI18n();
    const { deleteGearLater } = useUserGearsStore();
    const { showStatus, hideStatus, undo: shownUndo } = useStatusChip();
    const { errorToast } = useErrorToast();

    const deleteWithUndo = (
        gear: Pick<Gear, 'id'>,
        { message, onDelete }: { message: string; onDelete: () => unknown },
    ) => {
        const undo = () => {
            if (cancel()) showStatus(t('FEEDBACK_UNDONE'));
        };
        const cancel = deleteGearLater(gear.id, {
            onDelete: async () => {
                // e.g. when leaving the app before the time is up
                if (shownUndo.value === undo) hideStatus();
                await onDelete();
            },
            onError: (error) => errorToast('Failed to delete gear', error),
        });
        showStatus(message, { undo });
    };

    return { deleteWithUndo };
}
