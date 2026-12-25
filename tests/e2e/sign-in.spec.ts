import { devices, expect, test, type Page } from '@playwright/test';
import { isEmulatorRunning } from './emulator';

const { defaultBrowserType: _, ...iPhone } = devices['iPhone 15'];
const GOOGLE_PAGE = '**/emulator/auth/handler**';
const getSignInButton = (page: Page) =>
    page.getByRole('button', { name: /Sign in with Google/i }).first();

test.describe('Signing in on a phone (Firebase Emulators)', () => {
    test.use({ ...iPhone, locale: 'en-US' });
    test.beforeAll(async () => {
        const isRunning = await isEmulatorRunning();
        if (process.env.REQUIRE_EMULATOR === 'true') {
            expect(isRunning).toBe(true);
        }
        test.skip(!isRunning, 'Firebase Emulators are not running');
    });

    test('the home screen app comes back to the gears, not to the home page', async ({
        page,
    }) => {
        await page.addInitScript(() => {
            Object.defineProperty(navigator, 'standalone', { value: true });
        });
        // the page of Google, which knows where to go back to
        await page.route(GOOGLE_PAGE, (route) =>
            route.fulfill({ contentType: 'text/html', body: 'Google' }),
        );
        await page.goto('/');
        await getSignInButton(page).click();
        await page.waitForURL(GOOGLE_PAGE);
        const returnUrl = new URL(page.url()).searchParams.get('redirectUrl');
        expect(new URL(returnUrl!).pathname).toBe('/gears');

        // went back without signing in: the home page again
        await page.goBack();
        await expect(page).toHaveURL(/\/$/, { timeout: 25_000 });
        await expect(getSignInButton(page)).toBeVisible();
    });

    test('the home page is covered while signing in', async ({ page }) => {
        // the code which opens the Google window
        let fail = () => {};
        const isFailing = new Promise<void>((resolve) => (fail = resolve));
        await page.route('https://apis.google.com/**', async (route) => {
            await isFailing;
            await route.abort();
        });
        await page.goto('/');
        await getSignInButton(page).click();
        const cover = page.getByRole('status', { name: 'Loading' });
        await expect(cover).toBeVisible();

        fail();
        await expect(cover).toBeHidden({ timeout: 15_000 });
        await expect(getSignInButton(page)).toBeVisible();
    });
});
