/**
 * Gears that are hidden and about to be deleted, unless the user takes it back.
 * Kept on the device, so closing the app meanwhile doesn't bring them back.
 *
 * One localStorage item per gear, so tabs don't overwrite each other's.
 */
const PREFIX = 'everygram_gear_deletion:';
const getKey = (userId: string, gearId: string) =>
    `${PREFIX}${userId}:${gearId}`;

export const saveGearDeletion = (
    userId: string,
    gearId: string,
    deleteAt: number,
) => {
    try {
        localStorage.setItem(getKey(userId, gearId), String(deleteAt));
    } catch {
        // blocked or full: it is still deleted if the app stays open
    }
};

export const removeGearDeletion = (userId: string, gearId: string) => {
    try {
        localStorage.removeItem(getKey(userId, gearId));
    } catch {
        // see `saveGearDeletion`
    }
};

export const readGearDeletions = (
    userId: string,
): { gearId: string; deleteAt: number }[] => {
    const prefix = getKey(userId, '');
    try {
        return Object.keys(localStorage)
            .filter((key) => key.startsWith(prefix))
            .map((key) => ({
                gearId: key.slice(prefix.length),
                deleteAt: Number(localStorage.getItem(key)),
            }));
    } catch {
        return [];
    }
};

/** Not taken back meanwhile, maybe in another tab */
export const hasGearDeletion = (userId: string, gearId: string) =>
    readGearDeletions(userId).some((deletion) => deletion.gearId === gearId);
