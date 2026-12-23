export default function useArchiveReasonOptions() {
    const { t } = useI18n();
    const reasons: GearArchiveReason[] = [
        'unused',
        'lost',
        'broken',
        'sold',
        'given',
        'trashed',
        'other',
    ];
    const reasonToLabel = (reason: GearArchiveReason) =>
        t(`LABEL_ARCHIVE_REASON_${reason.toUpperCase()}`);

    return {
        reasonToLabel,
        reasonOptions: computed(() =>
            reasons.map((value) => ({ value, label: reasonToLabel(value) })),
        ),
    };
}
