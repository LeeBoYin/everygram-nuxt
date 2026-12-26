// The performance numbers of the app, from the browser to the admin page. The
// calculations are covered by `tests/unit/performance.test.mjs`.
import { test, expect, type Page } from '@playwright/test';
import { signInWithEmulator } from './emulator';

const PROJECT = 'projects/demo-everygram';
const DOCUMENTS = `http://127.0.0.1:8080/v1/${PROJECT}/databases/(default)/documents`;
// past the security rules of the emulators
const HEADERS = {
    Authorization: 'Bearer owner',
    'Content-Type': 'application/json',
};

const readMetrics = async (): Promise<string[]> => {
    const response = await fetch(
        `${DOCUMENTS}/performanceBatches?pageSize=300`,
        { headers: HEADERS },
    );
    const { documents = [] } = await response.json();
    return documents.flatMap((doc: any) =>
        doc.fields.samples.arrayValue.values.map(
            ({ mapValue: { fields } }: any) =>
                `${fields.page.stringValue}:${fields.name.stringValue}:${fields.load.stringValue}`,
        ),
    );
};

// as when switching to another tab
const hidePage = (page: Page) =>
    page.evaluate(() => {
        Object.defineProperty(document, 'visibilityState', {
            configurable: true,
            get: () => 'hidden',
        });
        document.dispatchEvent(new Event('visibilitychange'));
        delete (document as any).visibilityState;
    });

test.describe('Performance numbers (Firebase Emulators)', () => {
    test.skip(
        !process.env.FIREBASE_AUTH_EMULATOR_HOST &&
            !process.env.REQUIRE_EMULATOR,
        'Requires Firebase Emulator Suite',
    );

    test('are collected and shown to an admin', async ({ page }) => {
        await signInWithEmulator(page);
        await page.goto('/gears');
        await expect(
            page.getByRole('button', { name: /Create Gear/i }).first(),
        ).toBeVisible();
        await page.waitForTimeout(1000); // the page is idle, tokens are there
        await page.locator('a[href="/trips"]:visible').first().click();
        await expect(page).toHaveURL(/\/trips/);
        await page.waitForTimeout(500);
        await hidePage(page);
        await expect
            .poll(readMetrics)
            .toEqual(
                expect.arrayContaining([
                    expect.stringMatching(/^gears:ttfb:(cold|warm)$/),
                    expect.stringMatching(/^gears:data_ready:(cold|warm)$/),
                    'trips:data_ready:in_app',
                ]),
            );

        const yesterday = new Date(Date.now() + 8 * 3_600_000 - 86_400_000)
            .toISOString()
            .slice(0, 10);
        const row = {
            name: 'data_ready',
            value: 1500,
            page: 'gears',
            load: 'warm',
            platform: 'pwa',
            version: 'abcdef0',
        };
        await fetch(`${DOCUMENTS}/performanceDaily/production_${yesterday}`, {
            method: 'PATCH',
            headers: HEADERS,
            body: JSON.stringify({
                fields: {
                    env: { stringValue: 'production' },
                    date: { stringValue: yesterday },
                    samplesJson: {
                        stringValue: JSON.stringify(Array(40).fill(row)),
                    },
                },
            }),
        });
        await page.goto('/admin/performance');
        await expect(page).not.toHaveURL(/\/admin/);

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
        await fetch(
            `http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/${PROJECT}/accounts:update`,
            {
                method: 'POST',
                headers: HEADERS,
                body: JSON.stringify({
                    localId: uid,
                    customAttributes: '{"adminRole":"admin"}',
                }),
            },
        );
        await page.goto('/admin/performance');
        const shown = page.locator('tr[data-row="data_ready"]');
        await expect(shown).toContainText('1.5 秒');
        await expect(shown).toContainText('良好');
        await expect(page.locator('tr[data-row="abcdef0"]')).toBeVisible();
        await page.getByRole('button', { name: 'develop' }).click();
        await expect(page.getByText('這個範圍沒有效能數據')).toBeVisible();
    });
});
