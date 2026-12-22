import { purgeCache } from '@netlify/functions';

const TRIP_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

export default defineEventHandler(async (event) => {
    const id = getRouterParam(event, 'id');
    if (!id || !TRIP_ID_PATTERN.test(id)) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Invalid trip ID',
        });
    }

    const isNetlify =
        process.env.NETLIFY === 'true' || 'Netlify' in globalThis;
    if (!isNetlify) {
        return { purged: false, reason: 'not-netlify' };
    }

    const tag = `trip-share-${id}`;
    try {
        await purgeCache({ tags: [tag] });
        return { purged: true, tag };
    } catch (error) {
        console.error(`[purge-trip-share] Failed to purge tag ${tag}:`, error);
        return { purged: false, tag };
    }
});
