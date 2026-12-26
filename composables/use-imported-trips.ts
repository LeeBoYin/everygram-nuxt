const KEY = 'everygram_imported_trips';

/** The trips which have had gear imported into them, on this device */
export default function useImportedTrips() {
    const read = (): string[] => {
        try {
            const ids = JSON.parse(localStorage.getItem(KEY) ?? '[]');
            return Array.isArray(ids) ? ids : [];
        } catch {
            return [];
        }
    };
    const importedTripIds = ref<string[]>([]);
    onMounted(() => (importedTripIds.value = read()));

    return {
        hasImported: (tripId: string) => importedTripIds.value.includes(tripId),
        markImported: (tripId: string) => {
            importedTripIds.value = [...new Set([...read(), tripId])];
            try {
                localStorage.setItem(
                    KEY,
                    JSON.stringify(importedTripIds.value),
                );
            } catch {
                // nothing to remember it with
            }
        },
    };
}
