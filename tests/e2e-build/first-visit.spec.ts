import { expect, test } from '@playwright/test';

test.use({ serviceWorkers: 'block' });

test('a visitor does not load the code of the database', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', ({ message }) => pageErrors.push(message));
    const scripts: Promise<string>[] = [];
    page.on('response', (response) => {
        if (/\/_nuxt\/.+\.js$/.test(response.url())) {
            scripts.push(response.text());
        }
    });
    const iconRequests: string[] = [];
    page.on('request', (request) => {
        if (request.url().includes('/_nuxt_icon/')) {
            iconRequests.push(request.url());
        }
    });

    await page.goto('/');
    // loaded after the page
    const menuButton = page
        .locator('header')
        .getByRole('button', { name: 'Menu' })
        .last();
    await menuButton.click();
    await expect(page.locator('.eg-bottom-sheet')).toBeVisible();
    await page.waitForLoadState('networkidle');

    const code = (await Promise.all(scripts)).join('\n');
    expect(code).toContain('identitytoolkit'); // sign-in, so this is all of it
    expect(code).not.toContain('google.firestore.v1');
    // the icons came with the page and its files, not one by one
    expect(iconRequests).toEqual([]);
    expect(pageErrors).toEqual([]);
});
