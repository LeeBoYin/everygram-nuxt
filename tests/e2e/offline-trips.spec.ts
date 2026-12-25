import { expect, test, type Page } from '@playwright/test';
import { isEmulatorRunning, signInWithEmulator } from './emulator';

const FIRESTORE = 'http://127.0.0.1:8080';
const TRIPS = `${FIRESTORE}/v1/projects/demo-everygram/databases/(default)/documents/trip`;
const asAdmin = { Authorization: 'Bearer owner' };

/** Reads and writes like another device would */
const readTrip = async (id: string) => {
    const response = await fetch(`${TRIPS}/${id}`, { headers: asAdmin });
    return (await response.json()).fields;
};
const readField = async (id: string, field: string) =>
    (await readTrip(id))[field]?.stringValue;
const writeField = async (id: string, field: string, value: string) => {
    const response = await fetch(
        `${TRIPS}/${id}?updateMask.fieldPaths=${field}`,
        {
            method: 'PATCH',
            headers: asAdmin,
            body: JSON.stringify({
                fields: { [field]: { stringValue: value } },
            }),
        },
    );
    expect(response.ok).toBe(true);
};

const createTrip = async (page: Page, title: string) => {
    await page
        .getByRole('button', { name: /Create Trip/i })
        .first()
        .click();
    const dialog = page.locator('[role="dialog"][data-state="open"]');
    await dialog.locator('input').first().fill(title);
    await dialog.getByRole('button', { name: /^Create$/ }).click();
    await expect(dialog).toBeHidden();
};
const openTrip = async (page: Page, title: string) => {
    await page.getByText(title).first().click();
    await expect(page).toHaveURL(/\/trip\/[^/]+$/);
    return page.url().split('/').at(-1)!;
};
const rename = async (page: Page, title: string) => {
    const heading = page.getByRole('heading', { level: 1 });
    await heading.getByRole('button').click();
    await page.locator('h1 textarea').fill(title);
    await page.keyboard.press('Enter');
    await expect(heading).toHaveText(title);
};
const countEdits = (page: Page) =>
    page.evaluate(
        () =>
            Object.keys(localStorage).filter((key) =>
                key.startsWith('everygram_pending_edit:'),
            ).length,
    );
const blockServer = (page: Page) =>
    page.context().route(`${FIRESTORE}/**`, (route) => route.abort());
const unblockServer = (page: Page) => page.context().unroute(`${FIRESTORE}/**`);

test.use({ actionTimeout: 10_000 });

test.describe('Trips without a connection (Firebase Emulators)', () => {
    test.beforeAll(async () => {
        const isRunning = await isEmulatorRunning();
        if (process.env.REQUIRE_EMULATOR === 'true') {
            expect(isRunning).toBe(true);
        }
        test.skip(!isRunning, 'Firebase Emulators are not running');
    });
    test.beforeEach(async ({ page }) => {
        await signInWithEmulator(page);
        await page.goto('/trips');
    });

    test('edits are kept and sent when there is a connection again', async ({
        page,
    }) => {
        await createTrip(page, 'Online Trip');
        const id = await openTrip(page, 'Online Trip');
        expect(await countEdits(page)).toBe(0);

        await page.context().setOffline(true);
        await rename(page, 'Offline Name');
        await expect(page.getByText('Edits to sync: 1')).toBeVisible();
        await page.goBack();
        await expect(page.getByText('Offline Name').first()).toBeVisible();
        await createTrip(page, 'Offline Trip');
        await expect(page.getByText('Offline Trip').first()).toBeVisible();
        await expect(page.getByText('Edits to sync: 2')).toBeVisible();
        expect(await readField(id, 'title')).toBe('Online Trip');

        await page.context().setOffline(false);
        await expect
            .poll(() => readField(id, 'title'), { timeout: 30_000 })
            .toBe('Offline Name');
        await expect.poll(() => countEdits(page)).toBe(0);
        await expect(page.getByText(/Edits to sync/)).toBeHidden();
    });

    test('edits survive closing the app', async ({ page }) => {
        await createTrip(page, 'Kept Trip');
        const id = await openTrip(page, 'Kept Trip');
        await blockServer(page);
        await rename(page, 'Kept Name');
        await page.waitForTimeout(500); // until it is on the device
        await page.goto('/trips');
        await expect(page.getByText('Kept Name').first()).toBeVisible();
        await expect(page.getByText('Edits to sync: 1')).toBeVisible();

        await unblockServer(page);
        await page.goto('/trips');
        await expect
            .poll(() => readField(id, 'title'), { timeout: 30_000 })
            .toBe('Kept Name');
        await expect.poll(() => countEdits(page)).toBe(0);
        await expect(page.getByText(/not synced/)).toBeHidden();
    });

    test('tells about edits of a trip that was deleted meanwhile', async ({
        page,
    }) => {
        await createTrip(page, 'Gone Trip');
        const id = await openTrip(page, 'Gone Trip');
        await blockServer(page);
        await rename(page, 'Gone Name');
        await page.waitForTimeout(500);
        await page.goto('/terms/en');
        await fetch(`${TRIPS}/${id}`, { method: 'DELETE', headers: asAdmin });
        await unblockServer(page);

        await page.goto('/trips');
        await expect(page.getByText('Edits not synced: 1')).toBeVisible({
            timeout: 30_000,
        });
        await page.getByRole('button', { name: 'View', exact: true }).click();
        const dialog = page.getByRole('dialog', {
            name: 'Edits that were not synced',
        });
        await expect(dialog).toContainText('Gone Name');
        await expect(dialog).toContainText('This trip was deleted');
        await expect(
            dialog.getByRole('button', { name: 'Try Again' }),
        ).toBeHidden();
        await dialog.getByRole('button', { name: 'Discard' }).click();
        await expect(dialog).toBeHidden();
        expect(await countEdits(page)).toBe(0);
    });

    test('a refused edit can be tried again', async ({ page }) => {
        await createTrip(page, 'Refused Trip');
        const id = await openTrip(page, 'Refused Trip');
        // as if the server had refused it after the app was closed
        await page.evaluate((tripId) => {
            const userId = localStorage.getItem('everygram_local_data_owner');
            localStorage.setItem(
                `everygram_pending_edit:${userId}:1-a`,
                JSON.stringify({
                    id: '1-a',
                    userId,
                    type: 'trip',
                    docId: tripId,
                    title: 'Refused Trip',
                    changes: [{ path: 'description', value: 'Second try' }],
                    appVersion: 'test',
                }),
            );
        }, id);
        await page.reload();
        await page.getByRole('button', { name: 'View', exact: true }).click();
        const dialog = page.getByRole('dialog', {
            name: 'Edits that were not synced',
        });
        await dialog.getByRole('button', { name: 'Try Again' }).click();
        await expect(dialog).toBeHidden();
        expect(await readField(id, 'description')).toBe('Second try');
        expect(await countEdits(page)).toBe(0);
    });

    test('the form only saves what was changed', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await createTrip(page, 'Form Trip');
        const id = await openTrip(page, 'Form Trip');
        await page
            .locator('header button[aria-haspopup="true"]')
            .last()
            .click();
        await page.getByText('Edit Trip Information').click();
        const dialog = page.locator('[role="dialog"][data-state="open"]');
        await expect(dialog.locator('input').first()).toHaveValue('Form Trip');
        await writeField(id, 'description', 'From another device');
        await dialog.locator('input').first().fill('Form Name');
        await dialog.getByRole('button', { name: /^Save$/ }).click();
        await expect.poll(() => readField(id, 'title')).toBe('Form Name');
        expect(await readField(id, 'description')).toBe('From another device');
    });
});
