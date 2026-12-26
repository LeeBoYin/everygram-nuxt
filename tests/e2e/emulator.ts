import { expect, type Page } from '@playwright/test';

export const AUTH_EMULATOR_URL = 'http://127.0.0.1:9099';

export async function isEmulatorRunning(): Promise<boolean> {
    try {
        const res = await fetch(AUTH_EMULATOR_URL);
        return res.ok;
    } catch {
        return false;
    }
}

export async function signInWithEmulator(page: Page) {
    // the tour of a new account would cover the page
    await page.addInitScript(() =>
        localStorage.setItem('everygram_onboarding_seen', '1'),
    );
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

    await expect(page).toHaveURL(/\/gears/, { timeout: 20_000 });
}
