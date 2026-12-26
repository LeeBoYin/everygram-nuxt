import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    CHECKED_GEAR_FIELDS,
    assertValidGear,
    findInvalidGearField,
} from '../../utils/gear-rules.ts';
import { invalidGearValues, validGear } from '../gear-cases.mjs';

test('accepts what firestore.rules accept', () => {
    assert.equal(findInvalidGearField(validGear), undefined);
    assert.equal(
        findInvalidGearField({ category: 'c_aB3dE6gH9jK2mN5pQ8rS' }),
        undefined,
    );
    // a field to remove
    assert.equal(findInvalidGearField({ brand: undefined }), undefined);
});

for (const [label, data] of Object.entries(invalidGearValues)) {
    const [field] = Object.keys(data);
    // the photo, the times and unknown fields are left to `firestore.rules`
    if (!CHECKED_GEAR_FIELDS.includes(field)) continue;
    test(`refuses ${label}, as firestore.rules do`, () => {
        assert.equal(findInvalidGearField({ ...validGear, ...data }), field);
        assert.throws(() => assertValidGear(data));
    });
}
