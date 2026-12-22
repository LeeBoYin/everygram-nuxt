import { test, expect } from '@playwright/test';

test.describe('Public SSR routes & locale switching', () => {
    test('home page renders without runtime errors and supports locale switching', async ({
        page,
    }) => {
        const pageErrors: string[] = [];
        page.on('pageerror', (err) => pageErrors.push(err.message));

        const response = await page.goto('/');
        expect(response?.status()).toBe(200);

        await expect(page.locator('h1')).toBeVisible();
        await expect(page.getByText(/Welcome to Everygram/i)).toBeVisible();
        // Wait for client hydration + auth init before interacting with SSR header
        await expect(
            page.getByRole('button', { name: /Sign in with Google/i }).first(),
        ).toBeVisible();

        // Switch locale to 繁體中文 via header menu -> inline language submenu
        await page
            .locator('header')
            .getByRole('button', { name: 'Menu' })
            .click();
        await page.getByRole('menuitem', { name: /English/i }).click();
        await page.getByText('繁體中文', { exact: true }).click();

        // Menu remains open after selecting a locale and reflects the new locale
        await expect(
            page.getByRole('menuitem', { name: /繁體中文/ }),
        ).toBeVisible();
        expect(pageErrors).toEqual([]);
    });

    test('release notes, privacy and terms pages render via SSR', async ({
        page,
    }) => {
        const pageErrors: string[] = [];
        page.on('pageerror', (err) => pageErrors.push(err.message));

        for (const path of [
            '/release-notes',
            '/privacy',
            '/privacy/en',
            '/privacy/zh-tw',
            '/terms',
            '/terms/en',
            '/terms/zh-tw',
        ]) {
            const response = await page.goto(path);
            expect(response?.status(), `SSR status for ${path}`).toBe(200);
            await expect(page.locator('h1').first()).toBeVisible();
        }

        expect(pageErrors).toEqual([]);
    });

    test('unauthenticated visit to protected route redirects cleanly', async ({
        page,
    }) => {
        await page.goto('/gears');
        await expect(page).toHaveURL(/\/$/);
    });

    test('nonexistent trip-share returns 404 with no-store cache headers', async ({
        page,
    }) => {
        const response = await page.goto('/trip-share/__nonexistent_trip_id__');
        expect(response?.status()).toBe(404);
        const cacheControl = response?.headers()['cache-control'] || '';
        expect(cacheControl).toContain('no-store');
    });
});
