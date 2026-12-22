import test from 'node:test';
import assert from 'node:assert/strict';
import { getBaseWeightTier } from '../../utils/weight-tier.ts';

test('getBaseWeightTier returns null for single-day, dateless, or zero-weight trips', () => {
    assert.equal(getBaseWeightTier(2000, 0), null);
    assert.equal(getBaseWeightTier(2000, 1), null);
    assert.equal(getBaseWeightTier(0, 3), null);
    assert.equal(getBaseWeightTier(-100, 3), null);
});

test('getBaseWeightTier classifies multi-day base weights at exact boundaries', () => {
    assert.equal(getBaseWeightTier(1500, 2)?.key, 'sul');
    assert.equal(getBaseWeightTier(2270, 2)?.key, 'sul');
    assert.equal(getBaseWeightTier(2270, 2)?.shortLabel, 'SUL');
    assert.equal(getBaseWeightTier(2270, 2)?.label, 'Super Ultralight');

    assert.equal(getBaseWeightTier(2271, 2)?.key, 'ul');
    assert.equal(getBaseWeightTier(4500, 3)?.key, 'ul');
    assert.equal(getBaseWeightTier(4500, 3)?.shortLabel, 'UL');
    assert.equal(getBaseWeightTier(4500, 3)?.label, 'Ultralight');

    assert.equal(getBaseWeightTier(4501, 3)?.key, 'lw');
    assert.equal(getBaseWeightTier(9000, 4)?.key, 'lw');
    assert.equal(getBaseWeightTier(9000, 4)?.shortLabel, 'LW');
    assert.equal(getBaseWeightTier(9000, 4)?.label, 'Lightweight');

    assert.equal(getBaseWeightTier(9001, 4), null);
    assert.equal(getBaseWeightTier(12000, 5), null);
});
