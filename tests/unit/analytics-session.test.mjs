import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toImportSize } from '../../utils/analytics-params.ts';
import {
    getSessionPlatform,
    getSessionReferrer,
} from '../../utils/analytics-session.ts';

test('the installed app is its own platform, on phones and desktops', () => {
    for (const isCoarsePointer of [true, false]) {
        assert.equal(
            getSessionPlatform({ isStandalone: true, isCoarsePointer }),
            'pwa',
        );
    }
    assert.equal(
        getSessionPlatform({ isStandalone: false, isCoarsePointer: true }),
        'mobile',
    );
    assert.equal(
        getSessionPlatform({ isStandalone: false, isCoarsePointer: false }),
        'desktop',
    );
});

test('the referrer is sorted into a kind of site', () => {
    const internal = ['everygram.app', 'everygram.firebaseapp.com'];
    const cases = {
        direct: ['', 'not a url'],
        internal: [
            'https://everygram.app/gears',
            'https://everygram.firebaseapp.com/__/auth/handler',
            // back from Google sign-in, not a search
            'https://accounts.google.com/',
        ],
        search: [
            'https://www.google.com/',
            'https://www.google.com.tw/',
            'https://google.co.jp/',
            'https://www.bing.com/search?q=a',
            'https://tw.search.yahoo.com/',
            'https://duckduckgo.com/',
        ],
        social: [
            'https://l.facebook.com/',
            'https://www.instagram.com/',
            'https://www.threads.net/',
            'https://t.co/abc',
            'https://liff.line.me/',
            'https://old.reddit.com/',
            'https://youtu.be/abc',
            'https://www.ptt.cc/bbs',
            'https://www.dcard.tw/',
        ],
        other: [
            'https://mail.google.com/',
            'https://example.com/',
            'https://notfacebook.com/',
            'https://google.com.evil.example/',
        ],
    };
    for (const [category, referrers] of Object.entries(cases)) {
        for (const referrer of referrers) {
            assert.equal(
                getSessionReferrer(referrer, internal),
                category,
                referrer,
            );
        }
    }
});

test('an import is counted by size, not by number', () => {
    assert.deepEqual([1, 10, 11, 30, 31, 200].map(toImportSize), [
        '1-10',
        '1-10',
        '11-30',
        '11-30',
        '31+',
        '31+',
    ]);
});
