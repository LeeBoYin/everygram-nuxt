import { test, expect, type Page } from '@playwright/test';

/** The app does this for users who are signed in */
const installWorker = async (page: Page) => {
    await page.goto('/');
    await page.evaluate(async () => {
        await navigator.serviceWorker.register('/sw.js');
        await navigator.serviceWorker.ready;
    });
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
};
const isStoredPage = (page: Page) =>
    page.evaluate(() => !!document.querySelector('meta[name="stored-page"]'));

test('visitors do not download the whole app', async ({ page }) => {
    await page.goto('/');
    await expect(
        page.getByRole('button', { name: /Sign in with Google/i }).first(),
    ).toBeVisible();
    expect(
        await page.evaluate(
            async () =>
                (await navigator.serviceWorker.getRegistrations()).length,
        ),
    ).toBe(0);
});

test('the app starts without a connection', async ({ page, context }) => {
    await installWorker(page);
    await page.goto('/gears');
    expect(await isStoredPage(page)).toBe(false);

    await context.setOffline(true);
    await page.goto('/gears?source=pwa');
    expect(await isStoredPage(page)).toBe(true);
    // the app runs and has its texts: it sends someone who is not signed in home
    await expect(page).toHaveURL(/\/$/);
    await expect(
        page.getByRole('button', { name: /Sign in with Google/i }).first(),
    ).toBeVisible();
});

test('public pages are left to the browser', async ({ page, context }) => {
    await installWorker(page);
    await context.setOffline(true);
    await expect(page.goto('/terms')).rejects.toThrow(
        'ERR_INTERNET_DISCONNECTED',
    );
});
