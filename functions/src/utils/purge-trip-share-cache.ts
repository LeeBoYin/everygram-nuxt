import * as logger from 'firebase-functions/logger';

const SITE_URL = 'https://everygram.app';
const TIMEOUT_MS = 5000;

/**
 * Removes the public page of a trip from the CDN cache. Never throws: without
 * it the page is up to date a minute later, when the cache expires.
 */
export const purgeTripShareCache = async (tripId: string): Promise<boolean> => {
    // the emulators must not reach the real site
    if (process.env.FUNCTIONS_EMULATOR === 'true') {
        return false;
    }
    try {
        const response = await fetch(
            `${SITE_URL}/api/trip-share/${encodeURIComponent(tripId)}/purge`,
            { method: 'POST', signal: AbortSignal.timeout(TIMEOUT_MS) },
        );
        const { purged } = (await response.json()) as { purged?: boolean };
        if (!purged) {
            logger.warn('Trip share cache not purged.', {
                tripId,
                status: response.status,
            });
        }
        return purged === true;
    } catch (error) {
        logger.warn('Failed to purge trip share cache.', { tripId, error });
        return false;
    }
};
