// Smoke test of the event analytics page. Its calculations are covered by
// `tests/unit/admin-events.test.mjs`.
import { test, expect } from '@playwright/test';
import { signInWithEmulator } from './emulator';

const PROJECT = 'projects/demo-everygram';

// write to the emulators, past the security rules
const send = async (method: string, url: string, body: object) => {
    const response = await fetch(url, {
        method,
        headers: {
            Authorization: 'Bearer owner',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
    });
    expect(response.ok).toBe(true);
};

const map = (fields: object = {}) => ({ mapValue: { fields } });
const int = (value: number) => ({ integerValue: String(value) });

// one day of statistics, with nothing in it
const DATE = '2026-01-01';
const toPeriod = (withoutVersion: object) =>
    map({
        days: int(1),
        active: map({
            members: int(0),
            repeatMembers: int(0),
            guestSessions: int(0),
        }),
        events: map(),
        params: map(),
        eventPlatforms: map(),
        sessionPlatforms: map(),
        referrers: map(),
        funnels: map(),
        withoutVersion: map(withoutVersion),
    });

test.describe('Event analytics (Firebase Emulators)', () => {
    test.skip(
        !process.env.FIREBASE_AUTH_EMULATOR_HOST &&
            !process.env.REQUIRE_EMULATOR,
        'Requires Firebase Emulator Suite',
    );

    test('opens for an admin only', async ({ page }) => {
        await signInWithEmulator(page);
        await page.goto('/admin/events');
        await expect(page).not.toHaveURL(/\/admin/);

        await send(
            'PATCH',
            `http://127.0.0.1:8080/v1/${PROJECT}/databases/(default)/documents/analyticsDaily/${DATE}`,
            {
                fields: {
                    date: { stringValue: DATE },
                    events: map(),
                    windows: map({
                        '7': toPeriod({ sessions: int(0) }),
                        '30': toPeriod({
                            sessions: int(3),
                            lastDate: { stringValue: '2025-12-20' },
                        }),
                        '90': toPeriod({ sessions: int(0) }),
                    }),
                },
            },
        );
        // the uid of the signed in user, as the Auth SDK stored it
        const uid = await page.evaluate(
            () =>
                new Promise<string>((resolve) => {
                    const open = indexedDB.open('firebaseLocalStorageDb');
                    open.onsuccess = () => {
                        const request = open.result
                            .transaction('firebaseLocalStorage')
                            .objectStore('firebaseLocalStorage')
                            .getAll();
                        request.onsuccess = () =>
                            resolve(request.result[0].value.uid);
                    };
                }),
        );
        // the admin guard refreshes the token, so no new sign in is needed
        await send(
            'POST',
            `http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/${PROJECT}/accounts:update`,
            { localId: uid, customAttributes: '{"adminRole":"admin"}' },
        );

        await page.goto('/admin/events');
        await expect(
            page.getByText(`事件統計到 ${DATE}，每天凌晨更新`),
        ).toBeVisible();
        await expect(page.locator('tr[data-event]')).toHaveCount(45);
        await expect(
            page.getByText(/3\s+個工作階段使用舊版，最後一次在\s+2025-12-20/),
        ).toBeVisible();
        await page.getByRole('button', { name: '近 7 天' }).click();
        await expect(page.getByText('這段期間沒有人使用舊版。')).toBeVisible();
    });
});
