import { expect, test, type Page } from '@playwright/test';
import {
    AUTH_EMULATOR_URL,
    isEmulatorRunning,
    signInWithEmulator,
} from './emulator';

const CALLABLE_URL = '**/setTripPublished';

const createTrip = async (page: Page, title: string) => {
    await page.goto('/trips');
    await page
        .getByRole('button', { name: /Create Trip/i })
        .first()
        .click();
    const dialog = page.locator('[role="dialog"][data-state="open"]');
    await dialog.locator('input').first().fill(title);
    await dialog.getByRole('button', { name: /^Create$/ }).click();
    await page.getByText(title).click();
    await expect(page).toHaveURL(/\/trip\/[^/]+$/);
};

test.use({ actionTimeout: 10_000 });

test.describe('Publishing a trip (Firebase Emulators)', () => {
    test.beforeAll(async () => {
        if (await isEmulatorRunning()) return;
        if (process.env.REQUIRE_EMULATOR === 'true') {
            throw new Error(
                `Firebase Auth emulator not reachable at ${AUTH_EMULATOR_URL}.`,
            );
        }
        test.skip(true, 'Firebase Emulators not running');
    });

    test('failures change nothing, then publishes and unpublishes', async ({
        page,
        context,
    }) => {
        await signInWithEmulator(page);
        await createTrip(page, 'Publish Trip');
        const sharePath = `/trip-share/${page.url().split('/').pop()}`;
        const getShareStatus = async () =>
            (await page.request.get(sharePath)).status();

        await page.getByRole('button', { name: /^Share$/ }).click();
        const publish = page.getByRole('button', { name: /^Publish$/ });
        const unpublish = page.getByRole('button', { name: 'Unpublish' });

        // offline
        await context.setOffline(true);
        await publish.click();
        await expect(
            page
                .getByText(/You're offline/)
                .filter({ visible: true })
                .last(),
        ).toBeVisible();
        await context.setOffline(false);
        await expect(publish).toBeEnabled();

        // the backend no longer supports this frontend
        await page.route(CALLABLE_URL, (route) =>
            route.request().method() === 'POST'
                ? route.fulfill({
                      status: 400,
                      headers: { 'Access-Control-Allow-Origin': '*' },
                      json: {
                          error: {
                              status: 'FAILED_PRECONDITION',
                              message: 'Client is outdated',
                              details: { reason: 'client-outdated' },
                          },
                      },
                  })
                : route.fallback(),
        );
        await publish.click();
        await expect(
            page
                .getByRole('status')
                .filter({ hasText: 'New version available' }),
        ).toBeVisible();
        await page.unroute(CALLABLE_URL);
        await expect(publish).toBeEnabled();
        expect(await getShareStatus()).toBe(404);

        // the page is there, or gone, as soon as the button changes
        await publish.click();
        await expect(unpublish).toBeVisible({ timeout: 20_000 });
        expect(await getShareStatus()).toBe(200);
        await unpublish.click();
        await expect(publish).toBeVisible({ timeout: 20_000 });
        expect(await getShareStatus()).toBe(404);
    });
});
