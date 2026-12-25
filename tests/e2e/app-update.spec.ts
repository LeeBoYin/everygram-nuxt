import { test, expect, type Page } from '@playwright/test';

const FIVE_MINUTES_MS = 5 * 60 * 1000;

const releaseNewVersion = async (page: Page) => {
    let requests = 0;
    await page.route('**/builds/latest.json*', (route) => {
        requests++;
        return route.fulfill({ json: { id: 'newer-build', timestamp: 1 } });
    });
    return () => requests;
};

const returnToApp = (page: Page) =>
    page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

test.describe('Prompt for a new version', () => {
    test('coming back to the app offers the new version', async ({ page }) => {
        await page.clock.install();
        const getRequests = await releaseNewVersion(page);
        await page.goto('/');
        // hydrated once the header knows that nobody is signed in
        await expect(
            page.getByRole('button', { name: /Sign in with Google/i }).first(),
        ).toBeVisible();

        // right after loading the page there is nothing to look for
        await returnToApp(page);
        expect(getRequests()).toBe(0);

        await page.clock.fastForward(FIVE_MINUTES_MS);
        await returnToApp(page);
        const prompt = page.getByRole('status').filter({
            hasText: 'New version available',
        });
        await expect(prompt).toBeVisible();
        expect(getRequests()).toBe(1);

        await Promise.all([
            page.waitForEvent('load'),
            prompt.getByRole('button', { name: 'Update' }).click(),
        ]);
        await expect(prompt).toBeHidden();
    });

    test('the prompt goes away by itself and comes back later', async ({
        page,
    }) => {
        await page.clock.install();
        await releaseNewVersion(page);
        await page.goto('/');
        await expect(
            page.getByRole('button', { name: /Sign in with Google/i }).first(),
        ).toBeVisible();
        await page.clock.fastForward(FIVE_MINUTES_MS);
        await returnToApp(page);
        const prompt = page.getByText('New version available');
        await expect(prompt).toBeVisible();
        await page.clock.fastForward(20_000);
        await expect(prompt).toBeHidden();
        await returnToApp(page);
        await expect(prompt).toBeVisible();
    });
});
