/** The backend no longer supports this version of the frontend. */
export const isClientOutdatedError = (error: unknown): boolean =>
    (error as { details?: { reason?: unknown } } | null)?.details?.reason ===
    'client-outdated';

/** A `CategoryError` thrown by a function, or the error itself */
export const toCategoryError = (error: unknown): unknown => {
    const details = (error as { details?: any } | null)?.details;
    return details?.reason === 'category'
        ? new CategoryError(details.code, details.details)
        : error;
};
