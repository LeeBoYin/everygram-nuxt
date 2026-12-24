import { deleteField } from 'firebase/firestore';

type Field = 'title' | 'dates' | 'description';

// a local day: `new Date('2026-10-10')` is the day before in America
const toDate = (date?: string) => {
    const [year, month, day] = (date ?? '').split('-').map(Number);
    return year && month && day ? new Date(year, month - 1, day) : undefined;
};

/**
 * Edits the title, dates and description of a trip in place, on desktop:
 * leaving a field saves it. A field that is invalid or couldn't be saved stays
 * open with what was typed. The same for gears: `useGearAutosave`.
 */
export default function useTripAutosave(trip: Ref<Trip>) {
    const { t } = useI18n();
    const userTripsStore = useUserTripsStore();
    const { showStatus, hideStatus } = useStatusChip();
    const { errorToast } = useErrorToast();

    const openFields = ref<Field[]>([]);
    const errors = ref<Partial<Record<Field, string>>>({});
    const isOpen = (field: Field) => openFields.value.includes(field);

    // shown before they are saved, so a left field doesn't jump back
    const savingData = shallowRef<EditingTrip>({});
    const shownTrip = computed<Trip>(() => ({
        ...trip.value,
        ...savingData.value,
    }));

    const draft = reactive<{
        title: string;
        description: string;
        dateMode?: TripDateMode;
        startDate?: Date;
        endDate?: Date;
    }>({ title: '', description: '' });
    const resetDraft = (field: Field) => {
        const { title, description, dateMode, startDate, endDate } =
            shownTrip.value;
        if (field === 'title') draft.title = title;
        else if (field === 'description') draft.description = description ?? '';
        else {
            draft.dateMode = dateMode ?? constants.TRIP_DATE_MODE.single;
            draft.startDate = toDate(startDate);
            draft.endDate = dateMode === 'multi' ? toDate(endDate) : undefined;
        }
    };

    const minEndDate = computed(() => {
        if (!draft.startDate) return undefined;
        const nextDay = new Date(draft.startDate);
        nextDay.setDate(nextDay.getDate() + 1);
        return nextDay;
    });
    watch(minEndDate, (min) => {
        if (min && draft.endDate && draft.endDate < min) {
            draft.endDate = undefined;
        }
    });

    /** What to save, empty if only one of the dates was chosen */
    const getData = (field: Field): EditingTrip => {
        if (field === 'title') {
            return { title: draft.title.replace(/\s+/g, ' ').trim() };
        }
        if (field === 'description') return { description: draft.description };
        const { dateMode, startDate } = draft;
        const endDate = dateMode === 'multi' ? draft.endDate : startDate;
        // both were cleared: the trip has no dates any more
        if (!startDate && !(dateMode === 'multi' && draft.endDate)) {
            return { startDate: undefined, endDate: undefined };
        }
        return dateMode && startDate && endDate
            ? {
                  dateMode,
                  startDate: dataUtils.formatDateToString(startDate),
                  endDate: dataUtils.formatDateToString(endDate),
              }
            : {};
    };
    const getKeys = (data: EditingTrip) => Object.keys(data) as (keyof Trip)[];
    const isChanged = (field: Field) => {
        const data = getData(field);
        return getKeys(data).some(
            (key) => (data[key] ?? '') !== (shownTrip.value[key] ?? ''),
        );
    };

    const openField = (field: Field) => {
        if (isOpen(field)) return;
        resetDraft(field);
        openFields.value = [...openFields.value, field];
    };
    const setError = (field: Field, error?: string) => {
        errors.value = { ...errors.value, [field]: error };
    };
    const closeField = (field: Field) => {
        openFields.value = openFields.value.filter((name) => name !== field);
        setError(field);
    };

    const save = async (id: string, data: EditingTrip) => {
        // a write would wait for the connection instead of failing
        if (!navigator.onLine) return false;
        savingData.value = { ...savingData.value, ...data };
        try {
            await userTripsStore.updateTrip({
                id,
                // empty: cleared, or the first dates were undone
                tripData: Object.fromEntries(
                    Object.entries(data).map(([key, value]) => [
                        key,
                        value ?? deleteField(),
                    ]),
                ),
            });
            return true;
        } catch (error) {
            console.error('Failed to update trip', error);
            return false;
        } finally {
            // a later change of the same field is still on its way
            savingData.value = Object.fromEntries(
                Object.entries(savingData.value).filter(
                    ([key, value]) => value !== data[key as keyof Trip],
                ),
            );
        }
    };

    let isMounted = true;
    onBeforeUnmount(() => (isMounted = false));

    let lastSaveId = 0;
    const saveField = async (field: Field) => {
        const saveId = ++lastSaveId;
        hideStatus(); // its undo button belongs to the previous change
        const { id, title } = shownTrip.value;
        const data = getData(field);
        const draftBefore = { ...draft };
        const previousData = Object.fromEntries(
            getKeys(data).map((key) => [key, shownTrip.value[key]]),
        ) as EditingTrip;

        if (await save(id, data)) {
            // only the last of several quick changes can be undone
            if (!isMounted || saveId !== lastSaveId) return;
            showStatus(t('FEEDBACK_SAVED'), {
                undo: async () => {
                    if (!(await save(id, previousData))) {
                        errorToast(t('ERROR_SAVE_GEAR'));
                    } else if (isMounted) showStatus(t('FEEDBACK_UNDONE'));
                },
            });
        } else if (!isMounted || isOpen(field)) {
            errorToast(`${title}: ${t('ERROR_SAVE_GEAR')}`);
        } else {
            openField(field);
            if (field === 'title') draft.title = draftBefore.title;
            else if (field === 'description') {
                draft.description = draftBefore.description;
            } else {
                const { dateMode, startDate, endDate } = draftBefore;
                Object.assign(draft, { dateMode, startDate, endDate });
            }
            setError(field, t('ERROR_SAVE_GEAR'));
        }
    };

    /** Saves and closes a field, if it is valid */
    const leaveField = (field: Field) => {
        if (!isOpen(field)) return;
        if (field === 'title' && !getData('title').title) {
            setError(
                'title',
                t('VALIDATION.required', { label: t('LABEL_NAME') }),
            );
            return;
        }
        const hasChanges = isChanged(field);
        // longer ones were allowed before: they stay until they are edited
        const max = constants.LIMIT.maxTripDescriptionLength;
        if (
            field === 'description' &&
            hasChanges &&
            draft.description.length > max
        ) {
            setError(
                field,
                t('VALIDATION.maxLength', {
                    label: t('LABEL_DESCRIPTION'),
                    max,
                }),
            );
            return;
        }
        closeField(field);
        if (hasChanges) saveField(field);
    };

    const hasUnsaved = () => openFields.value.some(isChanged);
    useUnsavedGuard({
        isActive: () => openFields.value.length > 0,
        isDirty: hasUnsaved,
        beforeCheck: async () => {
            // after a failure it would fail again: asks instead
            openFields.value
                .filter((field) => !errors.value[field])
                .forEach(leaveField);
        },
        onDiscard: () => openFields.value.forEach(closeField),
        isUnloadUnsafe: () =>
            hasUnsaved() || Object.keys(savingData.value).length > 0,
    });

    return {
        shownTrip,
        draft,
        errors,
        minEndDate,
        isOpen,
        openField,
        leaveField,
        clearError: (field: Field) => setError(field),
    };
}
