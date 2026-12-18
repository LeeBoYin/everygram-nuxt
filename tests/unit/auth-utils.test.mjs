import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    getFirebaseAuthErrorCode,
    isPopupCancelledError,
    resolveAuthDomain,
    shouldFallbackToRedirect,
} from '../../utils/auth-utils.ts';

test('resolveAuthDomain uses first-party hostname on production and staging domains', () => {
    assert.equal(
        resolveAuthDomain({
            configuredAuthDomain: 'everygram.firebaseapp.com',
            currentHostname: 'everygram.app',
        }),
        'everygram.app',
    );
    assert.equal(
        resolveAuthDomain({
            configuredAuthDomain: 'everygram.firebaseapp.com',
            currentHostname: 'www.everygram.app',
        }),
        'www.everygram.app',
    );
    assert.equal(
        resolveAuthDomain({
            configuredAuthDomain: 'everygram.firebaseapp.com',
            currentHostname: 'develop--everygram.netlify.app',
        }),
        'develop--everygram.netlify.app',
    );
});

test('resolveAuthDomain keeps configured authDomain on localhost, previews, and SSR', () => {
    assert.equal(
        resolveAuthDomain({
            configuredAuthDomain: 'everygram.firebaseapp.com',
            currentHostname: 'localhost',
        }),
        'everygram.firebaseapp.com',
    );
    assert.equal(
        resolveAuthDomain({
            configuredAuthDomain: 'everygram.firebaseapp.com',
            currentHostname: 'deploy-preview-71--everygram.netlify.app',
        }),
        'everygram.firebaseapp.com',
    );
    assert.equal(
        resolveAuthDomain({
            configuredAuthDomain: 'everygram.firebaseapp.com',
            currentHostname: undefined,
        }),
        'everygram.firebaseapp.com',
    );
});

test('shouldFallbackToRedirect detects popup-blocked and unsupported environments', () => {
    assert.equal(
        shouldFallbackToRedirect({ code: 'auth/popup-blocked' }),
        true,
    );
    assert.equal(
        shouldFallbackToRedirect({
            code: 'auth/operation-not-supported-in-this-environment',
        }),
        true,
    );
    assert.equal(
        shouldFallbackToRedirect({ code: 'auth/popup-closed-by-user' }),
        false,
    );
    assert.equal(shouldFallbackToRedirect(new Error('boom')), false);
    assert.equal(shouldFallbackToRedirect(null), false);
});

test('isPopupCancelledError detects user-cancelled popup errors', () => {
    assert.equal(
        isPopupCancelledError({ code: 'auth/popup-closed-by-user' }),
        true,
    );
    assert.equal(
        isPopupCancelledError({ code: 'auth/cancelled-popup-request' }),
        true,
    );
    assert.equal(isPopupCancelledError({ code: 'auth/popup-blocked' }), false);
    assert.equal(getFirebaseAuthErrorCode({ code: 123 }), undefined);
});
