// Firestore rules tests. Usage: npm run test:rules (starts the emulator)
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, describe, test } from 'node:test';
import {
    assertFails,
    assertSucceeds,
    initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
    collection,
    deleteDoc,
    deleteField,
    doc,
    getDoc,
    getDocs,
    query,
    serverTimestamp,
    setDoc,
    setLogLevel,
    updateDoc,
    where,
    writeBatch,
} from 'firebase/firestore';

const CUSTOM_CATEGORY = 'c_aB3dE6gH9jK2mN5pQ8rS';
const ALICE = 'alice';
const BOB = 'bob';

// rejected writes are expected, do not log them
setLogLevel('silent');

let testEnv;

before(async () => {
    testEnv = await initializeTestEnvironment({
        projectId: 'demo-everygram',
        firestore: {
            rules: readFileSync(
                new URL('../firestore.rules', import.meta.url),
                'utf8',
            ),
        },
    });
});

beforeEach(() => testEnv.clearFirestore());

after(() => testEnv?.cleanup());

const dbOf = (uid) => testEnv.authenticatedContext(uid).firestore();

// writes a doc bypassing the rules
const seed = (path, data) =>
    testEnv.withSecurityRulesDisabled((context) =>
        setDoc(doc(context.firestore(), path), data),
    );

// the required fields of each collection, `label` is the one with the name
const COLLECTIONS = {
    gear: { label: 'name', fields: { weight: 100, category: 'others' } },
    trip: { label: 'title', fields: {} },
};

for (const [name, { label: labelField, fields }] of Object.entries(
    COLLECTIONS,
)) {
    describe(name, () => {
        const path = `${name}/doc1`;
        const ownDoc = {
            ...fields,
            [labelField]: 'old',
            role: { [ALICE]: 'owner' },
        };

        describe('create', () => {
            const create = (db, data) => setDoc(doc(db, path), data);

            test('with the creator as the only owner succeeds', async () => {
                await assertSucceeds(create(dbOf(ALICE), ownDoc));
            });

            const invalidRoles = {
                'another owner': { [ALICE]: 'owner', [BOB]: 'owner' },
                'another participant': {
                    [ALICE]: 'owner',
                    [BOB]: 'participant',
                },
                'another user only': { [BOB]: 'owner' },
                'creator not as owner': { [ALICE]: 'participant' },
                'an empty map': {},
                'a non-map value': 'owner',
            };
            for (const [label, role] of Object.entries(invalidRoles)) {
                test(`with role of ${label} fails`, async () => {
                    await assertFails(create(dbOf(ALICE), { ...ownDoc, role }));
                });
            }

            test('without role fails', async () => {
                const { role, ...data } = ownDoc;
                await assertFails(create(dbOf(ALICE), data));
            });

            test('without signing in fails', async () => {
                const db = testEnv.unauthenticatedContext().firestore();
                await assertFails(create(db, ownDoc));
            });
        });

        describe('update', () => {
            beforeEach(() => seed(path, ownDoc));

            const update = (uid, data) => updateDoc(doc(dbOf(uid), path), data);

            test('other fields succeeds', async () => {
                await assertSucceeds(update(ALICE, { [labelField]: 'new' }));
            });

            test('other fields with the same role succeeds', async () => {
                await assertSucceeds(
                    update(ALICE, { [labelField]: 'new', role: ownDoc.role }),
                );
            });

            const roleChanges = {
                'adding a user': { [`role.${BOB}`]: 'owner' },
                'replacing the map': { role: { [BOB]: 'owner' } },
                'changing the value': { [`role.${ALICE}`]: 'participant' },
                'removing the field': { role: deleteField() },
            };
            for (const [label, data] of Object.entries(roleChanges)) {
                test(`role by ${label} fails`, async () => {
                    await assertFails(update(ALICE, data));
                });
            }

            test('by overwriting the doc with another role fails', async () => {
                await assertFails(
                    setDoc(doc(dbOf(ALICE), path), {
                        ...ownDoc,
                        role: { [ALICE]: 'owner', [BOB]: 'owner' },
                    }),
                );
            });

            test('by a non-owner fails', async () => {
                await assertFails(update(BOB, { [labelField]: 'new' }));
            });
        });

        describe('read and delete', () => {
            beforeEach(() => seed(path, ownDoc));

            test('by the owner succeeds', async () => {
                const db = dbOf(ALICE);
                await assertSucceeds(getDoc(doc(db, path)));
                await assertSucceeds(
                    getDocs(
                        query(
                            collection(db, name),
                            where(`role.${ALICE}`, '==', 'owner'),
                        ),
                    ),
                );
                await assertSucceeds(deleteDoc(doc(db, path)));
            });

            test('by a non-owner fails', async () => {
                const db = dbOf(BOB);
                await assertFails(getDoc(doc(db, path)));
                await assertFails(
                    getDocs(
                        query(
                            collection(db, name),
                            where(`role.${ALICE}`, '==', 'owner'),
                        ),
                    ),
                );
                await assertFails(deleteDoc(doc(db, path)));
            });

            test('without signing in fails', async () => {
                const db = testEnv.unauthenticatedContext().firestore();
                await assertFails(getDoc(doc(db, path)));
                await assertFails(deleteDoc(doc(db, path)));
            });
        });
    });
}

describe('userMeta', () => {
    const path = `userMeta/${ALICE}`;
    const defaults = { userId: ALICE, locale: null, currency: null };
    const counts = {
        gearCount: 1,
        archivedGearCount: 1,
        tripCount: 1,
        tripShareCount: 1,
    };
    const merge = (db, data) => setDoc(doc(db, path), data, { merge: true });

    describe('create', () => {
        test('without counts succeeds', async () => {
            await assertSucceeds(merge(dbOf(ALICE), defaults));
        });

        for (const [field, value] of Object.entries(counts)) {
            test(`with ${field} fails`, async () => {
                await assertFails(
                    setDoc(doc(dbOf(ALICE), path), {
                        ...defaults,
                        [field]: value,
                    }),
                );
            });
        }

        test('by another user fails', async () => {
            await assertFails(setDoc(doc(dbOf(BOB), path), defaults));
        });
    });

    describe('update', () => {
        beforeEach(() => seed(path, { ...defaults, ...counts }));

        test('of locale and currency succeeds', async () => {
            await assertSucceeds(
                updateDoc(doc(dbOf(ALICE), path), {
                    locale: 'en',
                    currency: 'USD',
                }),
            );
        });

        test('merging the defaults into an existing doc succeeds', async () => {
            await assertSucceeds(merge(dbOf(ALICE), defaults));
        });

        for (const field of Object.keys(counts)) {
            test(`changing ${field} fails`, async () => {
                await assertFails(
                    updateDoc(doc(dbOf(ALICE), path), { [field]: 99 }),
                );
            });

            test(`removing ${field} fails`, async () => {
                await assertFails(
                    updateDoc(doc(dbOf(ALICE), path), {
                        [field]: deleteField(),
                    }),
                );
            });
        }

        test('overwriting the doc without the counts fails', async () => {
            await assertFails(setDoc(doc(dbOf(ALICE), path), defaults));
        });

        describe('gear categories', () => {
            const color = '#7C909B';
            const custom = {
                id: CUSTOM_CATEGORY,
                name: 'n'.repeat(20),
                icon: 'menu_book',
                color: '#87792F',
            };
            const packs = { id: 'packs', icon: 'backpack', color };
            const write = (list, updated = serverTimestamp(), extra = {}) =>
                updateDoc(doc(dbOf(ALICE), path), {
                    gearCategories: { list, updated, ...extra },
                    lastUpdated: serverTimestamp(),
                });
            const many = (length) => Array.from({ length }, () => custom);

            test('with 14 items succeeds', async () => {
                await assertSucceeds(write(many(14)));
            });

            test('with 15 items fails', async () => {
                await assertFails(write(many(15)));
            });

            test('with an icon shared with consumables succeeds', async () => {
                const list = many(14).map((item) => ({
                    ...item,
                    icon: 'medical_mask',
                }));
                await assertSucceeds(write(list));
            });

            test('with an empty list succeeds', async () => {
                await assertSucceeds(write([]));
            });

            test('with default categories, renamed or not, succeeds', async () => {
                await assertSucceeds(
                    write([packs, { ...packs, id: 'tools', name: '工具' }]),
                );
            });

            test('creating the doc with them succeeds', async () => {
                await testEnv.clearFirestore();
                await assertSucceeds(
                    setDoc(doc(dbOf(ALICE), path), {
                        ...defaults,
                        gearCategories: {
                            list: [custom],
                            updated: serverTimestamp(),
                        },
                    }),
                );
            });

            test('resetting them succeeds', async () => {
                await write([custom]);
                await assertSucceeds(
                    updateDoc(doc(dbOf(ALICE), path), {
                        gearCategories: deleteField(),
                    }),
                );
            });

            test('moving 100 gears in the same transaction succeeds', async () => {
                const db = dbOf(ALICE);
                const gear = {
                    name: 'n',
                    weight: 1,
                    category: CUSTOM_CATEGORY,
                    role: { [ALICE]: 'owner' },
                };
                const ids = Array.from({ length: 100 }, (_, i) => `g${i}`);
                await testEnv.withSecurityRulesDisabled(async (context) => {
                    const batch = writeBatch(context.firestore());
                    ids.forEach((id) =>
                        batch.set(doc(context.firestore(), `gear/${id}`), gear),
                    );
                    await batch.commit();
                });
                const batch = writeBatch(db);
                ids.forEach((id) =>
                    batch.update(doc(db, `gear/${id}`), {
                        category: 'others',
                        updated: serverTimestamp(),
                    }),
                );
                batch.set(
                    doc(db, `userGears/${ALICE}`),
                    { gears: { g0: { category: 'others' } } },
                    { merge: true },
                );
                batch.update(doc(db, path), {
                    gearCategories: {
                        list: many(14),
                        updated: serverTimestamp(),
                    },
                });
                await assertSucceeds(batch.commit());
            });

            const invalidItems = {
                'an unknown id': { ...custom, id: 'food' },
                'the uncategorized id': { ...packs, id: 'others' },
                'a custom category without name': {
                    id: CUSTOM_CATEGORY,
                    icon: 'atr',
                    color,
                },
                'an empty name of a custom one': { ...custom, name: '' },
                'a blank name': { ...packs, name: '  ' },
                'a name of two lines': { ...packs, name: 'a\nb' },
                'a name too long': { ...packs, name: 'n'.repeat(21) },
                'a name not a string': { ...packs, name: 1 },
                'an unknown color': { ...packs, color: '#BDC1C3' },
                'a color with more text': { ...packs, color: `${color};x` },
                'an unknown icon': { ...packs, icon: 'more_horiz' },
                'a missing icon': { id: 'packs', color },
                'an unknown field': { ...packs, x: 1 },
            };
            for (const [label, item] of Object.entries(invalidItems)) {
                test(`with ${label} fails`, async () => {
                    await assertFails(write([item]));
                    // the last position is checked as well
                    await assertFails(write([...many(13), item]));
                });
            }

            test('with a list not a list fails', async () => {
                await assertFails(write({ 0: packs }));
            });

            test('with another field fails', async () => {
                await assertFails(write([packs], serverTimestamp(), { x: 1 }));
            });

            test('with a time chosen by the client fails', async () => {
                await assertFails(write([packs], new Date()));
            });
        });

        describe('consumable categories', () => {
            const custom = {
                id: CUSTOM_CATEGORY,
                name: 'n'.repeat(20),
                icon: 'battery_charging_full_outline',
            };
            const food = { id: 'food', icon: 'restaurant' };
            const write = (list, updated = serverTimestamp(), extra = {}) =>
                updateDoc(doc(dbOf(ALICE), path), {
                    consumableCategories: { list, updated, ...extra },
                    lastUpdated: serverTimestamp(),
                });
            const many = (length) => Array.from({ length }, () => custom);

            test('with 0 to 14 items succeeds', async () => {
                await assertSucceeds(write([]));
                await assertSucceeds(
                    write([food, { ...food, id: 'medical', name: '藥品' }]),
                );
                await assertSucceeds(write(many(14)));
            });

            test('with 15 items fails', async () => {
                await assertFails(write(many(15)));
            });

            test('creating the doc with them succeeds, unless invalid', async () => {
                await testEnv.clearFirestore();
                const create = (item) =>
                    setDoc(doc(dbOf(ALICE), path), {
                        ...defaults,
                        consumableCategories: {
                            list: [item],
                            updated: serverTimestamp(),
                        },
                    });
                await assertFails(create({ ...custom, icon: 'atr' }));
                await assertSucceeds(create(custom));
            });

            test('moving consumables of 100 trips in the same transaction succeeds', async () => {
                const ids = Array.from({ length: 100 }, (_, i) => `t${i}`);
                const trip = {
                    title: 't',
                    role: { [ALICE]: 'owner' },
                    consumables: {
                        a: {
                            id: 'a',
                            name: 'a',
                            weight: 1,
                            category: CUSTOM_CATEGORY,
                        },
                    },
                };
                await testEnv.withSecurityRulesDisabled(async (context) => {
                    const batch = writeBatch(context.firestore());
                    ids.forEach((id) =>
                        batch.set(doc(context.firestore(), `trip/${id}`), trip),
                    );
                    await batch.commit();
                });
                const db = dbOf(ALICE);
                const batch = writeBatch(db);
                ids.forEach((id) =>
                    batch.update(doc(db, `trip/${id}`), {
                        'consumables.a.category': 'others',
                    }),
                );
                batch.update(doc(db, path), {
                    consumableCategories: {
                        list: many(14),
                        updated: serverTimestamp(),
                    },
                });
                await assertSucceeds(batch.commit());
            });

            const invalidItems = {
                'an unknown id': { ...custom, id: 'packs' },
                'the uncategorized id': { ...food, id: 'others' },
                'a custom category without name': {
                    id: CUSTOM_CATEGORY,
                    icon: 'egg',
                },
                'a blank name': { ...food, name: '  ' },
                'a name too long': { ...food, name: 'n'.repeat(21) },
                'an icon of gears only': { ...food, icon: 'backpack' },
                'a missing icon': { id: 'food' },
                'a color': { ...food, color: '#7C909B' },
            };
            for (const [label, item] of Object.entries(invalidItems)) {
                test(`with ${label} fails`, async () => {
                    await assertFails(write([item]));
                    // the last position is checked as well
                    await assertFails(write([...many(13), item]));
                });
            }

            test('with another field or a time of the client fails', async () => {
                await assertFails(write([food], serverTimestamp(), { x: 1 }));
                await assertFails(write([food], new Date()));
            });
        });

        test('by another user fails', async () => {
            await assertFails(
                updateDoc(doc(dbOf(BOB), path), { locale: 'en' }),
            );
        });
    });

    describe('read and delete', () => {
        beforeEach(() => seed(path, defaults));

        test('reading by the user succeeds', async () => {
            await assertSucceeds(getDoc(doc(dbOf(ALICE), path)));
        });

        test('reading by another user fails', async () => {
            await assertFails(getDoc(doc(dbOf(BOB), path)));
        });

        test('deleting fails', async () => {
            await assertFails(deleteDoc(doc(dbOf(ALICE), path)));
        });
    });
});

// the writes below have the same shape as the ones of stores/user-gears.ts
describe('gear fields', () => {
    const role = { [ALICE]: 'owner' };
    const image = { url: 'https://example.com/a.jpg', fileName: 'a' };
    // every field a client can set
    const fullGear = () => ({
        name: 'n'.repeat(100),
        role,
        weight: 100000,
        brand: { custom: 'b'.repeat(100) },
        category: 'packs',
        isForOneTrip: false,
        isArchived: false,
        created: serverTimestamp(),
        photo: image,
        description: 'd'.repeat(200),
        privateNote: 'p'.repeat(200),
        price: 0,
        currency: 'TWD',
        acquiredDate: '2026-01-01',
        imgUrl: { sm: 'https://x/s', lg: 'https://x/l' },
        source: 'lp',
        purchasedFrom: 's'.repeat(100),
        productUrl: 'https://example.com/tent?color=red#size',
    });
    const create = (data) => setDoc(doc(dbOf(ALICE), 'gear/g1'), data);
    const update = (data) => updateDoc(doc(dbOf(ALICE), 'gear/g1'), data);

    const invalidValues = {
        'a name too long': { name: 'n'.repeat(101) },
        'a name not a string': { name: 1 },
        'a negative weight': { weight: -1 },
        'a weight too large': { weight: 100001 },
        'a weight of null': { weight: null },
        'a weight of NaN': { weight: NaN },
        'a weight as string': { weight: '1' },
        'an unknown category': { category: 'food' },
        'a custom category id too short': { category: `c_${'a'.repeat(19)}` },
        'a custom category id too long': { category: `c_${'a'.repeat(21)}` },
        'a custom category id with other characters': {
            category: `c_${'a'.repeat(19)}.`,
        },
        'a category that is not a string': { category: 1 },
        'a brand with unknown keys': { brand: { custom: 'a', x: 1 } },
        'a brand too long': { brand: { custom: 'b'.repeat(101) } },
        'a brand not a map': { brand: 'a' },
        'a flag not a bool': { isArchived: 'yes' },
        'an unknown archive reason': { archiveReason: 'x' },
        'an archive note too long': { archiveNote: 'a'.repeat(51) },
        'a timestamp as string': { updated: '2026-01-01' },
        'a photo with unknown keys': { photo: { ...image, x: 1 } },
        'a photo url too long': { photo: { url: 'u'.repeat(2049) } },
        'a photo fileName with path traversal': {
            photo: { ...image, fileName: '../other' },
        },
        'a photo fileName with slash': {
            photo: { ...image, fileName: 'a/b' },
        },
        'a photo fileName empty': {
            photo: { ...image, fileName: '' },
        },
        'a description too long': { description: 'd'.repeat(201) },
        'a private note too long': { privateNote: 'p'.repeat(201) },
        'a negative price': { price: -1 },
        'a price of NaN': { price: NaN },
        'a currency too long': { currency: 'TWDD' },
        'an acquired date too long': { acquiredDate: '1'.repeat(41) },
        'an imgUrl with unknown keys': { imgUrl: { sm: 's', x: 'x' } },
        'an unknown source': { source: 'x' },
        'a purchase source too long': { purchasedFrom: 's'.repeat(101) },
        'a product url with an unsafe protocol': {
            productUrl: 'javascript:alert(1)',
        },
        'a product url without protocol': { productUrl: 'example.com' },
        'a product url too long': {
            productUrl: `https://example.com/${'a'.repeat(2048)}`,
        },
        'an unknown field': { evil: true },
    };

    describe('create', () => {
        test('with every field succeeds', async () => {
            await assertSucceeds(create(fullGear()));
        });

        for (const field of ['name', 'weight', 'category']) {
            test(`without ${field} fails`, async () => {
                const data = fullGear();
                delete data[field];
                await assertFails(create(data));
            });
        }

        test('in a custom category succeeds', async () => {
            await assertSucceeds(
                create({ ...fullGear(), category: CUSTOM_CATEGORY }),
            );
        });

        for (const [label, data] of Object.entries(invalidValues)) {
            test(`with ${label} fails`, async () => {
                await assertFails(create({ ...fullGear(), ...data }));
            });
        }

        // LIMIT.importLimit gears and userGears in one batch
        test('of 200 gears in a batch succeeds', async () => {
            const db = dbOf(ALICE);
            const batch = writeBatch(db);
            const gears = {};
            for (let i = 0; i < 200; i++) {
                batch.set(doc(db, `gear/g${i}`), fullGear());
                gears[`g${i}`] = { ...fullGear(), id: `g${i}` };
            }
            batch.set(
                doc(db, `userGears/${ALICE}`),
                { gears },
                { merge: true },
            );
            await assertSucceeds(batch.commit());
        });
    });

    describe('update', () => {
        beforeEach(() => seed('gear/g1', { ...fullGear(), created: null }));

        for (const [label, data] of Object.entries(invalidValues)) {
            test(`with ${label} fails`, async () => {
                await assertFails(update(data));
            });
        }

        test('of archiving and unarchiving succeeds', async () => {
            await assertSucceeds(
                update({
                    isArchived: true,
                    archiveReason: 'sold',
                    archiveNote: 'a'.repeat(50),
                    archived: serverTimestamp(),
                    updated: serverTimestamp(),
                }),
            );
            await assertSucceeds(
                update({
                    isArchived: deleteField(),
                    archiveReason: deleteField(),
                    archiveNote: deleteField(),
                    archived: deleteField(),
                    updated: serverTimestamp(),
                }),
            );
        });

        test('replacing the photo and removing imgUrl succeeds', async () => {
            await assertSucceeds(
                update({
                    photo: { ...image, fileName: 'b' },
                    imgUrl: deleteField(),
                }),
            );
        });
    });

    describe('update of a legacy doc', () => {
        beforeEach(() =>
            seed('gear/g1', {
                name: 'old',
                role,
                weight: null,
                description: 'd'.repeat(999),
                legacy: 1,
            }),
        );

        test('of other fields succeeds', async () => {
            await assertSucceeds(update({ name: 'new' }));
        });

        test('resending the unchanged values succeeds', async () => {
            await assertSucceeds(
                update({
                    name: 'new',
                    weight: null,
                    description: 'd'.repeat(999),
                }),
            );
        });

        test('removing a legacy field succeeds', async () => {
            await assertSucceeds(update({ legacy: deleteField() }));
        });

        test('changing a legacy field fails', async () => {
            await assertFails(update({ legacy: 2 }));
        });

        test('to another invalid value fails', async () => {
            await assertFails(update({ description: 'd'.repeat(998) }));
        });
    });
});

// the writes below have the same shape as the ones of stores/user-trips.ts
describe('trip fields', () => {
    const role = { [ALICE]: 'owner' };
    const emptyTrip = () => ({
        title: 't'.repeat(100),
        description: '',
        role,
        gears: {},
        wornGears: {},
        consumables: {},
        created: serverTimestamp(),
    });
    const create = (data) => setDoc(doc(dbOf(ALICE), 'trip/t1'), data);
    const update = (data) => updateDoc(doc(dbOf(ALICE), 'trip/t1'), data);
    const manyIds = Object.fromEntries(
        Array.from({ length: 501 }, (_, i) => [`g${i}`, {}]),
    );

    const invalidValues = {
        'a title too long': { title: 't'.repeat(101) },
        'a description too long': { description: 'd'.repeat(2001) },
        'an unknown date mode': { dateMode: 'x' },
        'a start date too long': { startDate: '1'.repeat(41) },
        'an end date not a string': { endDate: 1 },
        'a timestamp as string': { published: '2026-01-01' },
        'gears not a map': { gears: [] },
        'too many worn gears': { wornGears: manyIds },
        'consumables not a map': { consumables: 'x' },
        'a flag not a bool': { isPublished: 'yes' },
        'a banner image with unknown keys': { bannerImage: { x: 1 } },
        'a banner image fileName with path traversal': {
            bannerImage: {
                url: 'https://example.com/b.jpg',
                fileName: '../other',
            },
        },
        'packing not a map': { packing: [] },
        'packing with unknown section key': { packing: { extra: {} } },
        'packing gears not a map': { packing: { gears: [] } },
        'packing with too many gears': { packing: { gears: manyIds } },
        'an unknown field': { evil: true },
    };

    describe('create', () => {
        test('of an empty trip succeeds', async () => {
            await assertSucceeds(create(emptyTrip()));
        });

        test('without title fails', async () => {
            const { title, ...data } = emptyTrip();
            await assertFails(create(data));
        });

        for (const [label, data] of Object.entries(invalidValues)) {
            test(`with ${label} fails`, async () => {
                await assertFails(create({ ...emptyTrip(), ...data }));
            });
        }
    });

    describe('update', () => {
        beforeEach(() => seed('trip/t1', { ...emptyTrip(), created: null }));

        for (const [label, data] of Object.entries(invalidValues)) {
            test(`with ${label} fails`, async () => {
                await assertFails(update(data));
            });
        }

        test('of info, gears, consumables and publishing succeeds', async () => {
            await assertSucceeds(
                update({
                    description: 'd'.repeat(2000),
                    dateMode: 'multi',
                    startDate: '2026-01-01',
                    endDate: '2026-01-02',
                    bannerImage: {
                        url: 'https://example.com/b.jpg',
                        fileName: 'b',
                    },
                    updated: serverTimestamp(),
                }),
            );
            await assertSucceeds(
                update({
                    'gears.g1': { id: 'g1', quantity: 1 },
                    'consumables.c1': { id: 'c1', name: 'w', weight: 1 },
                }),
            );
            await assertSucceeds(
                update({
                    'gears.g1': deleteField(),
                    isPublished: true,
                    published: serverTimestamp(),
                }),
            );
        });

        test('of packing checklist via dot-notation and reset succeeds', async () => {
            await assertSucceeds(
                update({
                    'packing.gears.g1': true,
                    'packing.wornGears.w1': true,
                    'packing.consumables.c1': true,
                }),
            );
            await assertSucceeds(
                update({
                    'packing.gears.g1': deleteField(),
                }),
            );
            await assertSucceeds(
                update({
                    packing: deleteField(),
                }),
            );
        });

        test('of a legacy doc succeeds', async () => {
            await seed('trip/t1', { role, viewCount: 3, title: 1 });
            await assertSucceeds(update({ description: 'new' }));
        });
    });
});

describe('rateLimits', () => {
    const docPath = 'rateLimits/convertLighterpackGears_alice';

    beforeEach(() => seed(docPath, { timestamps: [1], updatedAt: 1 }));

    test('clients cannot read or write rateLimits', async () => {
        const db = testEnv.authenticatedContext('alice').firestore();
        await assertFails(getDoc(doc(db, docPath)));
        await assertFails(setDoc(doc(db, docPath), { timestamps: [] }));
        await assertFails(updateDoc(doc(db, docPath), { timestamps: [] }));
        await assertFails(deleteDoc(doc(db, docPath)));
    });
});

describe('tripPhoto', () => {
    const image = {
        url: 'https://example.com/a',
        fileName: 'a-lg',
        width: 1600,
        height: 1200,
    };
    const tag = { id: 't1', type: 'gear', itemId: 'g1', x: 0.5, y: 0.5 };
    const photo = {
        ownerUid: ALICE,
        tripId: 'trip1',
        order: 0,
        image,
        thumbnail: { ...image, fileName: 'a-sm', width: 640, height: 480 },
        tags: [tag],
        gearIds: ['g1'],
    };
    const refOf = (uid, id = 'trip1_0') => doc(dbOf(uid), `tripPhoto/${id}`);

    beforeEach(async () => {
        await seed('trip/trip1', { title: 't', role: { [ALICE]: 'owner' } });
        await seed('trip/bobs', { title: 't', role: { [BOB]: 'owner' } });
    });

    describe('create', () => {
        const create = (data, id) =>
            setDoc(refOf(ALICE, id), {
                ...photo,
                created: serverTimestamp(),
                ...data,
            });

        for (const slot of [0, 1, 2]) {
            test(`in slot ${slot} succeeds`, () =>
                assertSucceeds(create({}, `trip1_${slot}`)));
        }
        test('in a 4th slot fails', () => assertFails(create({}, 'trip1_3')));
        test('with an id of another trip fails', () =>
            assertFails(create({}, 'trip2_0')));
        test('in the trip of another user fails', () =>
            assertFails(create({ tripId: 'bobs' }, 'bobs_0')));
        test('in a trip which does not exist fails', () =>
            assertFails(create({ tripId: 'none' }, 'none_0')));
        test('for another owner fails', () =>
            assertFails(create({ ownerUid: BOB })));
        test('signed out fails', () =>
            assertFails(
                setDoc(
                    doc(
                        testEnv.unauthenticatedContext().firestore(),
                        'tripPhoto/trip1_0',
                    ),
                    photo,
                ),
            ));

        const invalid = {
            'an unknown field': { caption: 'x' },
            'shapes, which only functions write': { shapes: {} },
            'an unsafe file name': { image: { ...image, fileName: '../a' } },
            'an image without a size': {
                image: { url: image.url, fileName: 'a' },
            },
            'too many tags': { tags: Array(21).fill(tag) },
            'tags as a map': { tags: { a: tag } },
        };
        for (const [name, data] of Object.entries(invalid)) {
            test(`with ${name} fails`, () => assertFails(create(data)));
        }
    });

    describe('existing photo', () => {
        beforeEach(() => seed('tripPhoto/trip1_0', photo));

        test('the owner reads, tags, sorts and deletes it', async () => {
            await assertSucceeds(getDoc(refOf(ALICE)));
            await assertSucceeds(
                updateDoc(refOf(ALICE), {
                    tags: [],
                    gearIds: [],
                    order: 2,
                    updated: serverTimestamp(),
                }),
            );
            await assertSucceeds(deleteDoc(refOf(ALICE)));
        });
        test('the owner lists the own photos only', async () => {
            const photos = collection(dbOf(ALICE), 'tripPhoto');
            await assertSucceeds(
                getDocs(query(photos, where('ownerUid', '==', ALICE))),
            );
            await assertFails(getDocs(photos));
        });
        test('others can not read, change or delete it', async () => {
            await assertFails(getDoc(refOf(BOB)));
            await assertFails(updateDoc(refOf(BOB), { order: 1 }));
            await assertFails(deleteDoc(refOf(BOB)));
        });
        test('a taken slot can not be overwritten', () =>
            assertFails(
                setDoc(refOf(ALICE), {
                    ...photo,
                    image: { ...image, fileName: 'other' },
                }),
            ));
        test('the trip and the owner can not be changed', async () => {
            await assertFails(updateDoc(refOf(ALICE), { tripId: 'trip2' }));
            await assertFails(updateDoc(refOf(ALICE), { ownerUid: BOB }));
        });
        test('too many tags fail', () =>
            assertFails(
                updateDoc(refOf(ALICE), { tags: Array(21).fill(tag) }),
            ));
        test('only functions write the shapes, and tags stay editable', async () => {
            const shapes = { t1: { x: 0.5, y: 0.5, score: 1, model: 'm' } };
            await assertFails(updateDoc(refOf(ALICE), { shapes }));
            await seed('tripPhoto/trip1_0', { ...photo, shapes });
            await assertSucceeds(
                updateDoc(refOf(ALICE), {
                    tags: [],
                    gearIds: [],
                    updated: serverTimestamp(),
                }),
            );
        });
    });
});

describe('analytics', () => {
    const asRole = (adminRole) =>
        testEnv
            .authenticatedContext(ALICE, adminRole ? { adminRole } : {})
            .firestore();
    const VISITORS = {
        guest: () => testEnv.unauthenticatedContext().firestore(),
        member: () => asRole(),
        admin: () => asRole('admin'),
        owner: () => asRole('owner'),
    };
    // the statistics are for admins, the raw data is for nobody
    const COLLECTIONS = {
        analyticsDaily: true,
        analyticsMonthly: true,
        analyticsBatches: false,
        analyticsDailyMembers: false,
        performanceDaily: true,
        performanceBatches: false,
    };

    for (const [name, isAdminReadable] of Object.entries(COLLECTIONS)) {
        test(`${name}: who can read and write`, async () => {
            await seed(`${name}/doc1`, { memberKey: 'abc' });
            for (const [visitor, getDb] of Object.entries(VISITORS)) {
                const db = getDb();
                const canRead =
                    isAdminReadable && ['admin', 'owner'].includes(visitor);
                const check = canRead ? assertSucceeds : assertFails;
                await check(getDoc(doc(db, `${name}/doc1`)));
                await check(getDocs(collection(db, name)));
                await assertFails(setDoc(doc(db, `${name}/doc2`), {}));
                await assertFails(updateDoc(doc(db, `${name}/doc1`), { a: 1 }));
                await assertFails(deleteDoc(doc(db, `${name}/doc1`)));
            }
        });
    }
});
