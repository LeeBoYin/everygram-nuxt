import { deleteField, getFirestoreSdk } from './firestore/lazy.ts';
import { get as _get, isEqual as _isEqual } from 'lodash-es';

/**
 * Edits of trips and gears that the server has not confirmed yet, or refused.
 * Firestore keeps and sends them by itself, but after the app was closed it
 * can't tell that one was refused: the edit would be gone without a word.
 *
 * One localStorage item per edit, so tabs don't overwrite each other's.
 */
export type PendingChange = {
    /** Dot notation, e.g. `gears.<id>` */
    path: string;
    /** Missing if the field is removed */
    value?: unknown;
};
/** Also the name of the collection */
export type PendingEditType = 'trip' | 'gear';
export type PendingEdit = {
    /** Sorts by time */
    id: string;
    userId: string;
    type: PendingEditType;
    docId: string;
    /** Of the trip or gear */
    title: string;
    /** Creates it */
    isNew?: boolean;
    changes: PendingChange[];
    /** To convert the edit if the format of the data changes some day */
    appVersion: string;
    /** `missing`: the trip or gear was deleted */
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
                    const edit = JSON.parse(localStorage.getItem(key)!);
                    return edit.docId ? [edit] : [];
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

/** The data of a write. Times are left out: the server sets them. */
export const toPendingChanges = (
    data: Record<string, unknown>,
): PendingChange[] => {
    const { FieldValue, Timestamp } = getFirestoreSdk();
    return Object.entries(data).flatMap(([path, value]) => {
        if (value instanceof Timestamp) return [];
        if (!(value instanceof FieldValue)) return [{ path, value }];
        return value.isEqual(deleteField()) ? [{ path }] : [];
    });
};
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
 * The edits of one trip or gear, oldest first, that are not in the data of the
 * server. What a later edit changed again doesn't count.
 */
export const getMissingEdits = (
    edits: PendingEdit[],
    data: Record<string, unknown>,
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
                !_isEqual(_get(data, change.path), change.value)
            );
        }),
    );

export type PendingField =
    | 'name'
    | 'description'
    | 'dates'
    | 'gears'
    | 'consumables'
    | 'packing'
    | 'weight'
    | 'category'
    | 'brand'
    | 'photo'
    | 'price'
    | 'acquiredDate'
    | 'purchasedFrom'
    | 'productUrl'
    | 'privateNote'
    | 'archived'
    | 'library';
const FIELDS: Record<string, PendingField> = {
    title: 'name',
    description: 'description',
    dateMode: 'dates',
    startDate: 'dates',
    endDate: 'dates',
    gears: 'gears',
    wornGears: 'gears',
    consumables: 'consumables',
    packing: 'packing',
    name: 'name',
    weight: 'weight',
    category: 'category',
    brand: 'brand',
    photo: 'photo',
    price: 'price',
    currency: 'price',
    acquiredDate: 'acquiredDate',
    purchasedFrom: 'purchasedFrom',
    productUrl: 'productUrl',
    privateNote: 'privateNote',
    isArchived: 'archived',
    archiveReason: 'archived',
    archiveNote: 'archived',
};
/** What the edits changed, to tell the user */
export const getPendingFields = (edits: PendingEdit[]) => [
    ...new Set(
        edits
            .flatMap(({ changes }) => changes)
            // a new trip has all the fields, also the empty ones
            .filter(({ value }) => !_isEqual(value, {}) && value !== '')
            .flatMap(({ path, value }) => {
                // `true` when it is created for a trip
                if (path === 'isForOneTrip') return value ? [] : 'library';
                return FIELDS[path.split('.')[0]!] ?? [];
            }),
    ),
];
