// Checked against `firestore.rules` and `utils/gear-rules.ts`, which have to agree
export const image = { url: 'https://example.com/a.jpg', fileName: 'a' };

/** Every field a user can fill in, as long as allowed */
export const validGear = {
    name: 'n'.repeat(100),
    weight: 100000,
    brand: { custom: 'b'.repeat(100) },
    category: 'packs',
    isForOneTrip: false,
    isArchived: false,
    description: 'd'.repeat(200),
    privateNote: 'p'.repeat(200),
    price: 0,
    currency: 'TWD',
    acquiredDate: '2026-01-01',
    imgUrl: { sm: 'https://x/s', lg: 'https://x/l' },
    source: 'lp',
    purchasedFrom: 's'.repeat(100),
    productUrl: 'https://example.com/tent?color=red#size',
};

export const invalidGearValues = {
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
