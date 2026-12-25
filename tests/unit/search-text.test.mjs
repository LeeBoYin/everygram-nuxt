import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toSearchText } from '../../utils/search-text.ts';

test('toSearchText ignores accents, case and full width forms', () => {
    assert.equal(toSearchText('Fjällräven'), 'fjallraven');
    assert.ok(toSearchText('Fjällräven').includes(toSearchText('JÄLL')));
    assert.equal(
        toSearchText('Klättermusen Ørsted Straße'),
        'klattermusen orsted strasse',
    );
    assert.equal(toSearchText('ＭＳＲ'), 'msr');
});

test('toSearchText keeps the marks of other languages', () => {
    assert.equal(toSearchText('ガス缶'), 'ガス缶');
    assert.equal(toSearchText('배낭'), '배낭');
    assert.equal(toSearchText('睡袋 550'), '睡袋 550');
});
