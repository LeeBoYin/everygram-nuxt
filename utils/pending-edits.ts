import { FieldValue, deleteField } from 'firebase/firestore';
import { get as _get, isEqual as _isEqual } from 'lodash-es';

/**
 * Edits of trips that the server has not confirmed yet, or refused. Firestore
 * keeps and sends them by itself, but after the app was closed it can't tell
 * that one was refused: the edit would be gone without a word.
 *
 * One localStorage item per edit, so tabs don't overwrite each other's.
 */
export type PendingChange = {
    /** Dot notation, e.g. `gears.<id>` */
    path: string;
    /** Missing if the field is removed */
    value?: unknown;
};
export type PendingEdit = {
    /** Sorts by time */
    id: string;
    userId: string;
    tripId: string;
    tripTitle: string;
    /** Creates the trip */
    isNew?: boolean;
    changes: PendingChange[];
    /** To convert the edit if the format of the data changes some day */
    appVersion: string;
    /** `missing`: the trip was deleted */
    failure?: 'refused' | 'missing';
};

const PREFIX = 'everygram_pending_edit:';
const getKey = ({ userId, id }: Pick<PendingEdit, 'userId' | 'id'>) =>
    `${PREFIX}${userId}:${id}`;

export const isPendingEditKey = (key: string | null) =>
    key === null || key.startsWith(PREFIX); // null: everything was cleared

let lastTime = 0;
/** Ids of the same tab never have the same time */
export const createPendingEditId = () => {
    lastTime = Math.max(Date.now(), lastTime + 1);
    return `${lastTime}-${Math.random().toString(36).slice(2, 8)}`;
};

export const readPendingEdits = (userId: string): PendingEdit[] => {
    try {
        return Object.keys(localStorage)
            .filter((key) => key.startsWith(`${PREFIX}${userId}:`))
            .sort()
            .flatMap((key) => {
                try {
                    return [JSON.parse(localStorage.getItem(key)!)];
                } catch {
                    return [];
                }
            });
    } catch {
        return []; // blocked storage
    }
};
export const writePendingEdit = (edit: PendingEdit) => {
    try {
        localStorage.setItem(getKey(edit), JSON.stringify(edit));
    } catch (error) {
        // the edit itself is still saved, only a refusal could go unnoticed
        console.warn('Failed to keep track of an edit', error);
    }
};
export const removePendingEdit = (edit: PendingEdit) => {
    try {
        localStorage.removeItem(getKey(edit));
    } catch {
        // see `readPendingEdits`
    }
};
export const clearPendingEdits = (userId: string) =>
    readPendingEdits(userId).forEach(removePendingEdit);

/** The data of a write. Times set by the server are left out. */
export const toPendingChanges = (
    data: Record<string, unknown>,
): PendingChange[] =>
    Object.entries(data).flatMap(([path, value]) => {
        if (!(value instanceof FieldValue)) return [{ path, value }];
        return value.isEqual(deleteField()) ? [{ path }] : [];
    });
export const fromPendingChanges = (changes: PendingChange[]) =>
    Object.fromEntries(
        changes.map((change) => [
            change.path,
            'value' in change ? change.value : deleteField(),
        ]),
    );

const isSameOrInside = (path: string, parent: string) =>
    path === parent || path.startsWith(`${parent}.`);

/**
 * The edits of one trip, oldest first, that are not in the data of the server.
 * What a later edit changed again doesn't count.
 */
export const getMissingEdits = (
    edits: PendingEdit[],
    trip: Record<string, unknown>,
) =>
    edits.filter((edit, index) =>
        edit.changes.some((change) => {
            const isChangedAgain = edits
                .slice(index + 1)
                .some(({ changes }) =>
                    changes.some(
                        ({ path }) =>
                            isSameOrInside(path, change.path) ||
                            isSameOrInside(change.path, path),
                    ),
                );
            return (
                !isChangedAgain &&
                !_isEqual(_get(trip, change.path), change.value)
            );
        }),
    );

export type PendingField =
    'title' | 'description' | 'dates' | 'gears' | 'consumables' | 'packing';
const FIELDS: Record<string, PendingField> = {
    title: 'title',
    description: 'description',
    dateMode: 'dates',
    startDate: 'dates',
    endDate: 'dates',
    gears: 'gears',
    wornGears: 'gears',
    consumables: 'consumables',
    packing: 'packing',
};
/** What the edits changed, to tell the user */
export const getPendingFields = (edits: PendingEdit[]) => [
    ...new Set(
        edits
            .flatMap(({ changes }) => changes)
            // a new trip has all the fields, also the empty ones
            .filter(({ value }) => !_isEqual(value, {}) && value !== '')
            .flatMap(({ path }) => FIELDS[path.split('.')[0]!] ?? []),
    ),
];
