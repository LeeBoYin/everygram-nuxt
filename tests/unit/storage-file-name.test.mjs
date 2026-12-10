import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isSafeStorageFileName } from '../../functions/src/utils/storage-file-name.ts';

test('isSafeStorageFileName accepts valid single-segment file names', () => {
    for (const valid of [
        'a',
        'photo.jpg',
        '550e8400-e29b-41d4-a716-446655440000',
        'gear_01-2026.webp',
        'A'.repeat(200),
    ]) {
        assert.equal(isSafeStorageFileName(valid), true, valid);
    }
});

test('isSafeStorageFileName rejects path traversal and invalid values', () => {
    for (const invalid of [
        undefined,
        null,
        123,
        '',
        '.',
        '..',
        '../other',
        '../../user/victim/avatar',
        'a/b',
        'a\\b',
        'a..b',
        '.hidden',
        'with space.jpg',
        'a'.repeat(201),
    ]) {
        assert.equal(
            isSafeStorageFileName(invalid),
            false,
            JSON.stringify(invalid),
        );
    }
});
