import { devices, test, expect, type Page } from '@playwright/test';

const AUTH_EMULATOR_URL = 'http://127.0.0.1:9099';

async function isEmulatorRunning(): Promise<boolean> {
    try {
        const res = await fetch(AUTH_EMULATOR_URL);
        return res.ok;
    } catch {
        return false;
    }
}

async function signInWithEmulator(page: Page) {
    await page.goto('/');

    const signInButton = page
        .getByRole('button', { name: /Sign in with Google/i })
        .first();
    await expect(signInButton).toBeVisible();

    const popupPromise = page.waitForEvent('popup');
    await signInButton.click();
    const popup = await popupPromise;
    await popup.waitForLoadState('domcontentloaded');

    await popup.getByRole('button', { name: /Add new account/i }).click();
    await popup
        .getByRole('button', { name: /Auto-generate user information/i })
        .click();
    await popup
        .getByRole('button', { name: /Sign in with Google\.com/i })
        .click();

    await expect(page).toHaveURL(/\/trips/, { timeout: 20_000 });
}

test.describe('Core authenticated flows (Firebase Emulators)', () => {
    test.beforeAll(async () => {
        const running = await isEmulatorRunning();
        if (!running) {
            if (process.env.REQUIRE_EMULATOR === 'true') {
                throw new Error(
                    `Firebase Auth emulator not reachable at ${AUTH_EMULATOR_URL}. Run via \`npm run test:e2e\`.`,
                );
            }
            test.skip(
                true,
                'Firebase Emulators not running; use `npm run test:e2e` to execute emulator E2E tests.',
            );
        }
    });

    test('sign in, create gear, create trip, calculate weight, share SSR & packing checklist', async ({
        page,
    }) => {
        // 1. Sign in via Firebase Auth Emulator (register pageerror listener after
        // the cross-origin 127.0.0.1:9099 popup closes so Vue's `__v_isRef` probe on
        // the popup Window does not fail the test).
        await signInWithEmulator(page);

        const pageErrors: string[] = [];
        page.on('pageerror', (err) => pageErrors.push(err.message));

        // 2. Create a gear on /gears
        await page.goto('/gears');
        await page
            .getByRole('button', { name: /Create Gear/i })
            .first()
            .click();

        // Scope to `data-state="open"` for Nuxt UI UModal (Reka UI Dialog) and ignore Nuxt 4.7's hidden `@nuxt/devtools-onboard` dialog in dev mode.
        const gearDialog = page.locator('[role="dialog"][data-state="open"]');
        await expect(gearDialog).toBeVisible();

        await gearDialog
            .locator('.form-field', { hasText: /^Name/ })
            .locator('input')
            .first()
            .fill('E2E Ultralight Tent');
        await gearDialog
            .locator('.form-field', { hasText: /^Weight/ })
            .locator('input')
            .first()
            .fill('850');

        await gearDialog.getByRole('button', { name: /^Create$/ }).click();

        await expect(gearDialog).toBeHidden();
        await expect(page.getByText('E2E Ultralight Tent')).toBeVisible();
        await expect(page.getByText('850 g')).toBeVisible();

        // 3. Create a trip on /trips
        await page.goto('/trips');
        await page
            .getByRole('button', { name: /Create Trip/i })
            .first()
            .click();

        const tripDialog = page.locator('[role="dialog"][data-state="open"]');
        await expect(tripDialog).toBeVisible();

        await tripDialog
            .locator('.form-field', { hasText: /^Name/ })
            .locator('input')
            .first()
            .fill('E2E Jade Mountain');
        await tripDialog.getByRole('button', { name: /^Create$/ }).click();

        await expect(tripDialog).toBeHidden();
        await expect(page.getByText('E2E Jade Mountain')).toBeVisible();

        // Open trip detail page
        await page.getByText('E2E Jade Mountain').click();
        await expect(page).toHaveURL(/\/trip\/[^/]+$/);
        const tripId = page.url().split('/trip/')[1]!;

        // 4. Add gear to trip and verify weight calculation
        await page
            .getByRole('button', { name: /Add From Gears/i })
            .first()
            .click();

        const selectDialog = page.locator('[role="dialog"][data-state="open"]');
        await expect(selectDialog).toBeVisible();
        await selectDialog.getByText('E2E Ultralight Tent').click();
        await selectDialog
            .getByRole('button', { name: /Add To Trip/i })
            .click();

        await expect(selectDialog).toBeHidden();
        await expect(page.getByText('E2E Ultralight Tent')).toBeVisible();
        await expect(page.getByText('850 g').first()).toBeVisible();

        // 5. Publish trip & verify public SSR share + OG image pages
        await page.getByRole('button', { name: /\bShare$/i }).click();
        await page.getByRole('button', { name: /^Publish$/i }).click();
        await expect(
            page.getByRole('button', { name: /Unpublish/i }),
        ).toBeVisible({ timeout: 20_000 });

        // Wait for the async Cloud Function trigger to materialize `tripShare/{tripId}`
        await expect
            .poll(
                async () =>
                    (await page.request.get(`/trip-share/${tripId}`)).status(),
                { timeout: 20_000 },
            )
            .toBe(200);

        // Alternate desktop, mobile, desktop requests in the same SSR process.
        const sharePath = `/trip-share/${tripId}`;
        const mobile = await page.request.get(sharePath, {
            headers: { 'User-Agent': devices['iPhone 13'].userAgent },
        });
        expect(await mobile.text()).toMatch(/class="gear-photo [^"]*\bw-12\b/);

        // A desktop UA in a narrow window must hydrate before resizing the gear.
        const hydrationWarnings: string[] = [];
        page.on('console', (message) => {
            const text = message.text();
            if (/hydration/i.test(text) && text.includes('gear-photo')) {
                hydrationWarnings.push(text);
            }
        });
        const desktop = page.viewportSize()!;
        await page.setViewportSize({ width: 390, height: 844 });
        const shareResponse = await page.goto(sharePath);
        expect(shareResponse?.status()).toBe(200);
        expect(await shareResponse!.text()).toMatch(
            /class="gear-photo [^"]*\bw-16\b/,
        );
        const photo = page.locator('.gear-photo').first();
        await expect(photo).toHaveClass(/\bw-12\b/);
        expect(hydrationWarnings).toEqual([]);
        await page.setViewportSize(desktop);
        await expect(photo).toHaveClass(/\bw-16\b/);
        await expect(page.getByText('E2E Jade Mountain')).toBeVisible();
        await expect(page.getByText('E2E Ultralight Tent')).toBeVisible();
        await expect(page.getByText('850 g').first()).toBeVisible();

        const ogResponse = await page.goto(`/trip-og-image/${tripId}`);
        expect(ogResponse?.status()).toBe(200);
        await expect(page.getByText('E2E Jade Mountain')).toBeVisible();

        // 6. Packing checklist toggle & progress bar
        await page.goto(`/trip/${tripId}/packing`);
        const progressBar = page.getByRole('progressbar');
        await expect(progressBar).toHaveAttribute('aria-valuenow', '0');

        const packingItem = page
            .getByRole('checkbox')
            .filter({ hasText: 'E2E Ultralight Tent' });
        await packingItem.click();

        await expect(packingItem).toHaveAttribute('aria-checked', 'true');
        await expect(progressBar).toHaveAttribute('aria-valuenow', '100');

        await page.getByRole('button', { name: 'Unpacked (0)' }).click();
        await expect(packingItem).toHaveCount(0);
        await page.getByRole('button', { name: 'Show All Items' }).click();
        await expect(packingItem).toHaveAttribute('aria-checked', 'true');
        await packingItem.press('Space');
        await expect(progressBar).toHaveAttribute('aria-valuenow', '0');
        await packingItem.press('Enter');
        await expect(progressBar).toHaveAttribute('aria-valuenow', '100');

        expect(pageErrors).toEqual([]);
    });
});
