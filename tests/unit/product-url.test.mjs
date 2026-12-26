import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    normalizeProductUrl,
    shortenProductUrl,
} from '../../utils/product-url.ts';

test('product links are completed, and unsafe or invalid ones are rejected', () => {
    for (const [input, expected] of [
        ['https://example.com/a?b=1#c', 'https://example.com/a?b=1#c'],
        ['http://example.com', 'http://example.com/'],
        [' example.com/tent ', 'https://example.com/tent'],
        ['example.com:8080/tent', 'https://example.com:8080/tent'],
        ['', undefined],
        ['tent', undefined],
        ['not a link.com', undefined],
        ['javascript:alert(1)', undefined],
        ['javascript:alert.call(1)', undefined],
        ['data:text/html,a.b', undefined],
        ['ftp://example.com', undefined],
        [`https://example.com/${'a'.repeat(2048)}`, undefined],
        [undefined, undefined],
    ]) {
        assert.equal(normalizeProductUrl(input), expected, String(input));
    }
});

test('product links are shortened to their domain', () => {
    for (const [href, expected] of [
        ['https://www.example.com/shop/tents?id=1', 'example.com/...'],
        ['https://shop.example.com/', 'shop.example.com'],
        ['https://example.com/?id=1', 'example.com/...'],
        ['http://example.com:8080/a', 'example.com:8080/...'],
    ]) {
        assert.equal(shortenProductUrl(href), expected);
    }
});
