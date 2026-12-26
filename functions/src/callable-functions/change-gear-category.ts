import {
    CallableRequest,
    HttpsError,
    onCall,
} from 'firebase-functions/v2/https';
import { CategoryError, type CategoryChange } from '../shared/category-changes';
import {
    CATEGORY_LIMIT,
    CATEGORY_MAX_MOVED_ITEMS,
    GEAR_CATEGORY_KEYS,
    isCustomGearCategoryId,
    isGearCategoryConfig,
} from '../shared/gear-categories';
import { OG_CARD_LOCALE_MESSAGES } from '../shared/og-card-assets';
import { requireClientVersion } from '../utils/client-version';
import { isGearId } from '../utils/gear-id';
import {
    saveGearCategoryChange,
    type GearCategoryMove,
} from '../utils/save-gear-category-change';

const MIN_CLIENT_VERSION = 1;

const isCategoryId = (id: unknown): id is string =>
    isCustomGearCategoryId(id) ||
    GEAR_CATEGORY_KEYS.includes(id as DefaultGearCategory);

/** `undefined` if the input is not valid */
const parseMove = (data: any): GearCategoryMove | undefined => {
    const change = data.change as CategoryChange | undefined;
    if (change?.type === 'delete') {
        const { type, id, moveTo } = change;
        return isCategoryId(id) && id !== 'others' && isCategoryId(moveTo)
            ? { change: { type, id, moveTo } }
            : undefined;
    }
    if (change?.type === 'restore') {
        const { type, category, index } = change;
        const { ids, movedTo } = data.restored ?? {};
        return isGearCategoryConfig(category) &&
            Number.isInteger(index) &&
            index >= 0 &&
            index <= CATEGORY_LIMIT &&
            Array.isArray(ids) &&
            ids.length <= CATEGORY_MAX_MOVED_ITEMS &&
            ids.every(isGearId) &&
            isCategoryId(movedTo)
            ? {
                  change: { type, category, index },
                  restored: { ids: [...new Set<string>(ids)], movedTo },
              }
            : undefined;
    }
    return undefined;
};

/** The names the user sees: a restored one must not be taken meanwhile */
const createGetLabel = (locale: unknown) => {
    const messages =
        typeof locale === 'string' &&
        Object.hasOwn(OG_CARD_LOCALE_MESSAGES, locale)
            ? OG_CARD_LOCALE_MESSAGES[
                  locale as keyof typeof OG_CARD_LOCALE_MESSAGES
              ]
            : OG_CARD_LOCALE_MESSAGES.en;
    return ({ id, name }: { id: string; name?: string }) =>
        name || messages[`GEAR_CATEGORY_${id.toUpperCase()}`] || id;
};

// Deletes a gear category and moves its gears to another one, or takes that
// back: all of it, or nothing.
export const changeGearCategory = onCall(
    { region: 'asia-northeast1', enforceAppCheck: true },
    async (request: CallableRequest<any>) => {
        const userId = request.auth?.uid;
        if (!userId) {
            throw new HttpsError('unauthenticated', 'Login required');
        }
        requireClientVersion(request.data, MIN_CLIENT_VERSION);
        const move = parseMove(request.data);
        if (!move) {
            throw new HttpsError('invalid-argument', 'Invalid change');
        }

        try {
            return await saveGearCategoryChange({
                ...move,
                userId,
                getLabel: createGetLabel(request.data.locale),
            });
        } catch (error) {
            // the user has to decide what to do
            if (error instanceof CategoryError) {
                throw new HttpsError('failed-precondition', error.message, {
                    reason: 'category',
                    code: error.code,
                    details: error.details,
                });
            }
            throw error;
        }
    },
);
