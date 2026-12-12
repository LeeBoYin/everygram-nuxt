import { useConfirm } from 'primevue/useconfirm';
import { useToast } from 'primevue/usetoast';

type PendingChange = {
    section: TripPackingSection;
    itemId: string;
    packed: boolean;
};

const FLUSH_DEBOUNCE_MS = 600;

export function useTripPacking(
    trip: ComputedRef<Trip | undefined>,
    gearMap: Ref<Record<string, Gear>>,
) {
    const userTripsStore = useUserTripsStore();
    const { errorToast } = useErrorToast();
    const confirm = useConfirm();
    const toast = useToast();
    const i18n = useI18n();

    const pendingChanges = ref<Record<string, PendingChange>>({});
    const isPendingReset = ref(false);
    let flushTimer: ReturnType<typeof setTimeout> | null = null;

    const clearFlushTimer = () => {
        if (flushTimer !== null) {
            clearTimeout(flushTimer);
            flushTimer = null;
        }
    };

    // Merge server packing state with optimistic local changes
    const effectivePacking = computed<TripPacking>(() => {
        const base: TripPacking = isPendingReset.value
            ? { gears: {}, wornGears: {}, consumables: {} }
            : {
                  gears: { ...(trip.value?.packing?.gears || {}) },
                  wornGears: { ...(trip.value?.packing?.wornGears || {}) },
                  consumables: { ...(trip.value?.packing?.consumables || {}) },
              };

        for (const change of Object.values(pendingChanges.value)) {
            const sectionMap = base[change.section] || {};
            if (change.packed) {
                sectionMap[change.itemId] = true;
            } else {
                delete sectionMap[change.itemId];
            }
            base[change.section] = sectionMap;
        }

        return base;
    });

    const summary = computed(() =>
        trip.value
            ? tripPacking.getTripPackingSummary(
                  trip.value,
                  gearMap.value,
                  effectivePacking.value,
              )
            : tripPacking.getTripPackingSummary(
                  { gears: {}, wornGears: {}, consumables: {} },
                  {},
              ),
    );

    const isPacked = (section: TripPackingSection, itemId: string): boolean =>
        tripPacking.isItemPacked(effectivePacking.value, section, itemId);

    const flush = async (targetTripId?: string) => {
        clearFlushTimer();
        const tripId = targetTripId ?? trip.value?.id;
        const entries = Object.entries(pendingChanges.value);
        if (!tripId || !entries.length) {
            return;
        }

        const batch = entries.map(([, change]) => change);
        try {
            await userTripsStore.updateTripPacking(tripId, batch);
            const nextPending = { ...pendingChanges.value };
            for (const [key, change] of entries) {
                // Only clear if the user hasn't toggled this item again while flushing
                if (nextPending[key]?.packed === change.packed) {
                    delete nextPending[key];
                }
            }
            pendingChanges.value = nextPending;
        } catch (error) {
            // Revert failed optimistic changes to match persisted state
            const nextPending = { ...pendingChanges.value };
            for (const [key, change] of entries) {
                if (nextPending[key]?.packed === change.packed) {
                    delete nextPending[key];
                }
            }
            pendingChanges.value = nextPending;
            errorToast('Failed to save packing checklist', error);
        }
    };

    const scheduleFlush = () => {
        clearFlushTimer();
        flushTimer = setTimeout(() => {
            flush();
        }, FLUSH_DEBOUNCE_MS);
    };

    const toggleItem = (section: TripPackingSection, itemId: string) => {
        const tripId = trip.value?.id;
        if (!tripId) {
            return;
        }

        const wasComplete = summary.value.isComplete;
        const nextPacked = !isPacked(section, itemId);
        const key = `${section}:${itemId}`;

        pendingChanges.value = {
            ...pendingChanges.value,
            [key]: { section, itemId, packed: nextPacked },
        };

        if (!wasComplete && nextPacked && summary.value.isComplete) {
            analyticsUtils.log(
                constants.ANALYTICS_EVENTS.COMPLETE_TRIP_PACKING,
                { trip_id: tripId },
            );
        }

        scheduleFlush();
    };

    const resetAll = async () => {
        const tripId = trip.value?.id;
        if (!tripId) {
            return;
        }

        clearFlushTimer();
        pendingChanges.value = {};
        isPendingReset.value = true;
        try {
            await userTripsStore.resetTripPacking(tripId);
            analyticsUtils.log(constants.ANALYTICS_EVENTS.RESET_TRIP_PACKING, {
                trip_id: tripId,
            });
            toast.add({
                severity: 'secondary',
                summary: i18n.t('FEEDBACK_PACKING_RESET'),
                life: constants.TOAST_TTL,
            });
        } catch (error) {
            errorToast('Failed to reset packing checklist', error);
        } finally {
            isPendingReset.value = false;
        }
    };

    const confirmResetAll = () => {
        confirm.require({
            message: i18n.t('MESSAGE_CONFIRM_RESET_PACKING'),
            header: i18n.t('ACTION_RESET_PACKING'),
            icon: 'pi pi-exclamation-triangle',
            rejectClass: 'p-button-secondary p-button-outlined',
            acceptClass: 'p-button-danger p-button-outlined',
            rejectLabel: i18n.t('ACTION_CANCEL'),
            acceptLabel: i18n.t('ACTION_RESET_PACKING'),
            accept: () => {
                resetAll();
            },
        });
    };

    // Flush pending changes if the user switches trips or leaves the page
    watch(
        () => trip.value?.id,
        (newId, oldId) => {
            if (oldId && oldId !== newId) {
                flush(oldId);
            }
        },
    );

    const onPageHide = () => {
        flush();
    };
    const onVisibilityChange = () => {
        if (document.visibilityState === 'hidden') {
            flush();
        }
    };

    onMounted(() => {
        window.addEventListener('pagehide', onPageHide);
        document.addEventListener('visibilitychange', onVisibilityChange);
    });

    onBeforeUnmount(() => {
        window.removeEventListener('pagehide', onPageHide);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        flush();
    });

    return {
        effectivePacking,
        summary,
        isPacked,
        toggleItem,
        flush,
        confirmResetAll,
    };
}
