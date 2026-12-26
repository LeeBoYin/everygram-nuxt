import { Timestamp } from 'firebase-admin/firestore';
import {
    CallableRequest,
    HttpsError,
    onCall,
} from 'firebase-functions/v2/https';
import {
    CHECKED_GEAR_FIELDS,
    findInvalidGearField,
} from '../shared/gear-rules';
import { LIMIT } from '../shared/limits';
import { requireClientVersion } from '../utils/client-version';
import { isGearId } from '../utils/gear-id';
import {
    MissingGearError,
    importGears as saveGears,
    type ImportedGear,
} from '../utils/import-gears';

const MIN_CLIENT_VERSION = 1;
const REQUIRED_FIELDS = ['name', 'weight', 'category'];
// `archived` is sent in milliseconds
const FIELDS = new Set<string>([...CHECKED_GEAR_FIELDS, 'archived']);

const isTime = (value: unknown): value is number =>
    Number.isInteger(value) && Math.abs(value as number) < 1e14;

const refuse = (message: string): never => {
    throw new HttpsError('invalid-argument', message);
};

/** The rules of Firestore don't apply here, so everything is checked. */
const parseGear = (input: any, isNew: boolean): ImportedGear => {
    const { id, gearData } = input ?? {};
    if (!isGearId(id)) return refuse('Invalid gear id');
    if (!gearData || typeof gearData !== 'object' || Array.isArray(gearData)) {
        return refuse('Invalid gear');
    }
    const fields: Record<string, unknown> = {};
    for (const [field, value] of Object.entries(gearData)) {
        if (!FIELDS.has(field)) refuse(`Unknown gear field: ${field}`);
        // null stands for a field to remove
        fields[field] = value ?? undefined;
    }
    const { archived, ...checked } = fields;
    const isMissing = (field: string) => fields[field] === undefined;
    const invalid =
        findInvalidGearField(checked) ??
        REQUIRED_FIELDS.find(
            (field) => (isNew || field in fields) && isMissing(field),
        ) ??
        (archived !== undefined && !isTime(archived) ? 'archived' : undefined);
    if (invalid) refuse(`Invalid gear field: ${invalid}`);
    return {
        id,
        gearData: isTime(archived)
            ? { ...fields, archived: Timestamp.fromMillis(archived) }
            : fields,
    };
};

// Creates and updates the gears picked from a file or from LighterPack: all of
// them, or none.
export const importGears = onCall(
    { region: 'asia-northeast1', enforceAppCheck: true },
    async (request: CallableRequest<any>) => {
        const userId = request.auth?.uid;
        if (!userId) {
            throw new HttpsError('unauthenticated', 'Login required');
        }
        requireClientVersion(request.data, MIN_CLIENT_VERSION);
        const { creates, updates } = request.data;
        if (!Array.isArray(creates) || !Array.isArray(updates)) {
            return refuse('creates and updates are required');
        }
        const total = creates.length + updates.length;
        if (!total || total > LIMIT.importLimit) {
            return refuse('Invalid number of gears');
        }
        const gears = {
            creates: creates.map((gear) => parseGear(gear, true)),
            updates: updates.map((gear) => parseGear(gear, false)),
        };
        const ids = [...gears.creates, ...gears.updates].map(({ id }) => id);
        if (new Set(ids).size !== total) refuse('A gear is included twice');

        try {
            await saveGears({ userId, ...gears });
        } catch (error) {
            if (error instanceof MissingGearError) {
                throw new HttpsError('not-found', error.message);
            }
            throw error;
        }
        return { created: creates.length, updated: updates.length };
    },
);
