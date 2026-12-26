import { readFileSync } from 'node:fs';
import { test, expect, type Browser, type Page } from '@playwright/test';
import {
    AUTH_EMULATOR_URL,
    isEmulatorRunning,
    signInWithEmulator,
} from './emulator';

const { emulators } = JSON.parse(readFileSync('firebase.json', 'utf8'));
const DOCUMENTS = `http://127.0.0.1:${emulators.firestore.port}/v1/projects/demo-everygram/databases/(default)/documents`;
const OWNER = { Authorization: 'Bearer owner' };

const toValue = (value: unknown): object =>
    typeof value === 'string'
        ? { stringValue: value }
        : {
              mapValue: {
                  fields: Object.fromEntries(
                      Object.entries(value as object).map(([key, child]) => [
                          key,
                          toValue(child),
                      ]),
                  ),
              },
          };
const writeDoc = async (path: string, data: Record<string, unknown>) => {
    const response = await fetch(`${DOCUMENTS}/${path}`, {
        method: 'PATCH',
        headers: OWNER,
        body: JSON.stringify({
            fields: Object.fromEntries(
                Object.entries(data).map(([key, value]) => [
                    key,
                    toValue(value),
                ]),
            ),
        }),
    });
    expect(response.ok).toBe(true);
};
const getUserId = (page: Page) =>
    page.evaluate(() => localStorage.getItem('everygram_local_data_owner')!);

/** `categories` has one item for each gear to create */
const seedGears = async (userId: string, categories: string[]) => {
    const gears: Record<string, object> = {};
    for (const [index, category] of categories.entries()) {
        const id = `${userId}-${index}`;
        const gear = {
            name: `Gear ${index}`,
            category,
            role: { [userId]: 'owner' },
        };
        await writeDoc(`gear/${id}`, gear);
        gears[id] = { ...gear, id };
    }
    await writeDoc(`userGears/${userId}`, { gears });
};

const getRow = (page: Page, name: string) =>
    page.locator('li[id^="category-"]', { hasText: name });
const getDialog = (page: Page) =>
    page.getByRole('dialog').filter({ hasText: 'Delete “' });
const openDelete = async (page: Page, name: string) => {
    await getRow(page, name).getByRole('button').nth(1).click();
    await page.getByRole('button', { name: 'Delete category' }).click();
    await expect(getDialog(page)).toBeVisible();
};
const chooseTarget = async (page: Page, name: string) => {
    await getDialog(page).getByRole('combobox').click();
    await page.getByRole('option', { name, exact: true }).click();
};
const confirmDelete = (page: Page) =>
    getDialog(page)
        .getByRole('button', { name: 'Delete', exact: true })
        .click();

const openCategories = async (page: Page) => {
    await page.goto('/gear-categories');
    await expect(getRow(page, 'Tools')).toBeVisible();
};

/** Signs in to the same account on another device */
const openSecondDevice = async (browser: Browser, userId: string) => {
    const response = await fetch(
        `${AUTH_EMULATOR_URL}/identitytoolkit.googleapis.com/v1/projects/demo-everygram/accounts:lookup`,
        {
            method: 'POST',
            headers: { ...OWNER, 'Content-Type': 'application/json' },
            body: JSON.stringify({ localId: [userId] }),
        },
    );
    const { email } = (await response.json()).users[0];
    const context = await browser.newContext();
    const page = await context.newPage();
    // the tour would cover the page
    await page.addInitScript(() =>
        localStorage.setItem('everygram_onboarding_seen', '1'),
    );
    await page.goto('/');
    const popupPromise = page.waitForEvent('popup');
    await page
        .getByRole('button', { name: /Sign in with Google/i })
        .first()
        .click();
    const popup = await popupPromise;
    // the emulator's page ignores clicks until it has loaded
    await popup.waitForLoadState('load');
    await popup.getByText(email).click();
    await expect(page).toHaveURL(/\/gears/, { timeout: 20_000 });
    return page;
};

test.describe('Gear categories', () => {
    test.beforeEach(async ({ page }) => {
        test.skip(!(await isEmulatorRunning()), 'Emulator is not running');
        await signInWithEmulator(page);
        await seedGears(await getUserId(page), ['tools', 'tools', 'packs']);
        await openCategories(page);
        await expect(getRow(page, 'Tools')).toContainText('2');
    });

    test('counts change together with the list', async ({ page }) => {
        // the count of the target at the moment the deleted row goes away
        const countWhenGone = page.evaluate(
            () =>
                new Promise<string>((resolve) => {
                    const find = (name: string) =>
                        [
                            ...document.querySelectorAll<HTMLElement>(
                                'li[id^="category-"]',
                            ),
                        ].find((row) => row.innerText.includes(name));
                    new MutationObserver((_, observer) => {
                        if (find('Tools')) return;
                        observer.disconnect();
                        resolve(find('Packs')!.innerText);
                    }).observe(document.body, {
                        childList: true,
                        subtree: true,
                    });
                }),
        );
        // the listeners hear of the change before the backend answers
        await page.route('**/changeGearCategory', async (route) => {
            const response = await route.fetch();
            await new Promise((r) => setTimeout(r, 1500));
            await route.fulfill({ response });
        });
        await openDelete(page, 'Tools');
        await chooseTarget(page, 'Packs');
        await confirmDelete(page);
        expect(await countWhenGone).toContain('3');

        await page
            .locator('.status-chip')
            .getByRole('button', { name: 'Undo' })
            .click();
        await expect(getRow(page, 'Tools')).toContainText('2');
        await expect(getRow(page, 'Packs')).toContainText('1');
    });

    test('from the field of a gear: manage them, and create up to the limit', async ({
        page,
    }) => {
        await page.goto('/gears');
        await page.getByText('Gear 0').first().click();
        await expect(page).toHaveURL(/gear=/);
        const panel = page.locator('.form-panel[data-state="open"]');
        const openList = async () => {
            await panel.locator('[data-value="category"]').click();
            await expect(page.getByRole('listbox')).toBeVisible();
        };
        await openList();
        await page
            .getByRole('listbox')
            .getByRole('link', { name: 'Manage Categories' })
            .click();
        await expect(page).toHaveURL(/\/gear-categories$/);
        await page.getByRole('button', { name: 'Back to Gears' }).click();
        await expect(page).toHaveURL(/\/gears\?gear=/);

        const limit = page.getByText('You have reached the limit of 14');
        for (const name of ['One', 'Two', 'Three', 'Four']) {
            await expect(limit).toHaveCount(0);
            await openList();
            await page.getByRole('option', { name: 'New category' }).click();
            await page.locator('#category-name').fill(name);
            await page.keyboard.press('Enter');
            await expect(page.locator('#category-name')).toHaveCount(0);
            await expect(
                panel.locator('[data-value="category"]'),
            ).toContainText(name);
        }
        await expect(limit.first()).toBeVisible();
        await openList();
        await expect(
            page.getByRole('option', { name: 'New category' }),
        ).toHaveCount(0);
    });

    for (const isStale of [false, true]) {
        test(`a target deleted on another device, ${isStale ? 'confirmed on coming back online' : 'already heard of'}`, async ({
            page,
            browser,
        }) => {
            const userId = await getUserId(page);
            const other = await openSecondDevice(browser, userId);
            await openCategories(other);
            await openDelete(page, 'Tools');
            await chooseTarget(page, 'Cookware');

            if (isStale) await page.context().setOffline(true);
            await openDelete(other, 'Cookware');
            await confirmDelete(other);
            await expect(getRow(other, 'Cookware')).toHaveCount(0);

            const error = getDialog(page).getByRole('alert');
            if (isStale) {
                await page.context().setOffline(false);
                // it may hear of the change before the click lands, which
                // then finds the button disabled: the outcome is the same
                await getDialog(page)
                    .getByRole('button', { name: 'Delete', exact: true })
                    .click({ timeout: 1000 })
                    .catch(() => {});
            }
            await expect(error).toHaveText(
                '“Cookware” has been deleted. Choose another category.',
            );
            await expect(
                getDialog(page).getByRole('button', {
                    name: 'Delete',
                    exact: true,
                }),
            ).toBeDisabled();

            await chooseTarget(page, 'Packs');
            await expect(error).toHaveCount(0);
            await confirmDelete(page);
            await expect(getRow(page, 'Tools')).toHaveCount(0);
            await expect(getRow(page, 'Packs')).toContainText('3');
            await other.context().close();
        });
    }
});
