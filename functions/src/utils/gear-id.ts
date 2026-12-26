/** Ids come from the frontend, and others would be another path */
export const isGearId = (id: unknown): id is string =>
    typeof id === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(id);
