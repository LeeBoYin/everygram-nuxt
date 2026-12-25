/** The backend no longer supports this version of the frontend. */
export const isClientOutdatedError = (error: unknown): boolean =>
    (error as { details?: { reason?: unknown } } | null)?.details?.reason ===
    'client-outdated';
