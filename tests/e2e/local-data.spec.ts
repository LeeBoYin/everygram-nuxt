import { devices, expect, test, type Page } from '@playwright/test';
import { isEmulatorRunning, signInWithEmulator } from './emulator';

const FIRESTORE = 'http://127.0.0.1:8080';
const DOCUMENTS = `${FIRESTORE}/v1/projects/demo-everygram/databases/(default)/documents`;

const getUserId = (page: Page) =>
    page.evaluate(() => localStorage.getItem('everygram_local_data_owner'));

const toGearFields = (userId: string, name: string, index: number) => ({
    name: { stringValue: name },
    weight: { integerValue: 100 + index },
    category: { stringValue: 'packs' },
    role: { mapValue: { fields: { [userId]: { stringValue: 'owner' } } } },
});
const request = async (path: string, method: string, body?: object) => {
    const response = await fetch(`${DOCUMENTS}/${path}`, {
        method,
        headers: { Authorization: 'Bearer owner' },
        ...(body && { body: JSON.stringify(body) }),
    });
    expect(response.ok).toBe(true);
};
const getGearId = (userId: string, index: number) =>
    `${userId}-${String(index).padStart(2, '0')}`;
const writeGears = (userId: string, names: string[]) =>
    Promise.all(
        names.map((name, index) =>
            request(`gear/${getGearId(userId, index)}`, 'PATCH', {
                fields: toGearFields(userId, name, index),
            }),
        ),
    );
/** Names of the documents that are kept on the device */
const readLocalDocuments = (page: Page) =>
    page.evaluate(async () => {
        const databases = (await indexedDB.databases()).filter(({ name }) =>
            name?.startsWith('firestore/'),
        );
        const documents: string[] = [];
        for (const { name } of databases) {
            const db = await new Promise<IDBDatabase>((resolve, reject) => {
                const request = indexedDB.open(name!);
                request.onsuccess = () => resolve(request.result);
                request.onerror = () => reject(request.error);
            });
            if (db.objectStoreNames.contains('remoteDocumentsV14')) {
                const rows = await new Promise<unknown[]>((resolve) => {
                    const request = db
                        .transaction('remoteDocumentsV14')
                        .objectStore('remoteDocumentsV14')
                        .getAll();
                    request.onsuccess = () => resolve(request.result);
                });
                documents.push(...rows.map((row) => JSON.stringify(row)));
            }
            db.close();
        }
        return documents;
    });

test.describe('Data kept on the device (Firebase Emulators)', () => {
    test.beforeAll(async () => {
        const isRunning = await isEmulatorRunning();
        if (process.env.REQUIRE_EMULATOR === 'true') {
            expect(isRunning).toBe(true);
        }
        test.skip(!isRunning, 'Firebase Emulators are not running');
    });

    test('shows the last gears without the server, then the new ones', async ({
        page,
        context,
    }) => {
        await signInWithEmulator(page);
        await expect.poll(() => getUserId(page)).toBeTruthy();
        const userId = (await getUserId(page))!;
        const names = Array.from({ length: 40 }, (_, i) => `Old gear ${i}`);
        await writeGears(userId, names);
        // more than are rendered at first
        await expect(page.getByText('Old gear 39')).toBeVisible();
        await expect.poll(() => readLocalDocuments(page)).not.toHaveLength(0);

        await context.route(`${FIRESTORE}/**`, (route) => route.abort());
        await page.goto('/gears');
        await expect(
            page.getByText('Old gear 0', { exact: true }),
        ).toBeVisible();
        await expect(page.getByText('Old gear 39')).toBeVisible();

        // not known yet whether it exists
        await page.goto('/trip/unknown');
        await page.waitForTimeout(2000);
        await expect(page.getByText('Trip not found')).toBeHidden();

        await writeGears(userId, ['New gear']);
        await Promise.all(
            names
                .slice(1)
                .map((_, i) =>
                    request(`gear/${getGearId(userId, i + 1)}`, 'DELETE'),
                ),
        );
        await context.unroute(`${FIRESTORE}/**`);
        await page.goto('/trip/unknown');
        await expect(page.getByText('Trip not found').first()).toBeVisible();
        await page.goto('/gears');
        await expect(page.getByText('New gear')).toBeVisible();
        await expect(page.getByText('Old gear 39')).toBeHidden();
    });

    test('signing out removes the data, also with a second tab', async ({
        page,
        context,
    }) => {
        await signInWithEmulator(page);
        await expect.poll(() => getUserId(page)).toBeTruthy();
        const userId = (await getUserId(page))!;
        await writeGears(userId, ['Secret gear']);
        await expect(page.getByText('Secret gear')).toBeVisible();
        const otherPage = await context.newPage();
        await otherPage.goto('/gears');
        await expect(otherPage.getByText('Secret gear')).toBeVisible();
        const readOwn = async () =>
            (await readLocalDocuments(page)).filter((row) =>
                row.includes(userId),
            );
        await expect.poll(readOwn).not.toHaveLength(0);

        await page.locator('button[aria-controls="user-menu"]:visible').click();
        await page.getByRole('button', { name: /Sign Out/i }).click();
        await expect(page).toHaveURL(/\/$/);
        await expect(
            page.getByRole('button', { name: /Sign in with Google/i }).first(),
        ).toBeVisible();
        await expect(otherPage.getByText('Secret gear')).toBeHidden();
        await expect.poll(readOwn, { timeout: 15_000 }).toHaveLength(0);
        await expect.poll(() => getUserId(page)).toBeNull();
    });

    test('another account can sign in while a paused tab holds the data', async ({
        page,
        context,
    }) => {
        await signInWithEmulator(page);
        await expect.poll(() => getUserId(page)).toBeTruthy();
        const userId = (await getUserId(page))!;
        await writeGears(userId, ['Secret gear']);
        await expect(page.getByText('Secret gear')).toBeVisible();

        // Safari doesn't tell a paused tab to let go of the data
        const pausedPage = await context.newPage();
        // not a page of the app: that one would load again and let go
        await pausedPage.goto('/image/empty-gear.webp');
        await pausedPage.evaluate(async () => {
            for (const { name } of await indexedDB.databases()) {
                if (!name?.startsWith('firestore/')) continue;
                await new Promise<void>((resolve) => {
                    const request = indexedDB.open(name);
                    request.onsuccess = () => {
                        // kept, or it may be closed as unused
                        Object.assign(window, { heldData: request.result });
                        resolve();
                    };
                });
            }
        });
        expect(await pausedPage.evaluate(() => 'heldData' in window)).toBe(
            true,
        );

        await page.locator('button[aria-controls="user-menu"]:visible').click();
        await page.getByRole('button', { name: /Sign Out/i }).click();
        await expect(
            page.getByRole('button', { name: /Sign in with Google/i }).first(),
        ).toBeVisible();
        await signInWithEmulator(page);
        await expect.poll(() => getUserId(page)).not.toBe(userId);
        await expect.poll(() => getUserId(page)).toBeTruthy();
        await writeGears((await getUserId(page))!, ['Own gear']);
        await expect(page.getByText('Own gear')).toBeVisible({
            timeout: 15_000,
        });
        await expect(page.getByText('Secret gear')).toBeHidden();

        // the data goes as soon as the tab is closed
        await pausedPage.close();
        await page.reload();
        await expect(page.getByText('Own gear')).toBeVisible();
        expect(
            (await readLocalDocuments(page)).some((row) =>
                row.includes('Secret gear'),
            ),
        ).toBe(false);
    });

    test('an expired session keeps the data', async ({ page }) => {
        await signInWithEmulator(page);
        await expect.poll(() => getUserId(page)).toBeTruthy();
        const userId = (await getUserId(page))!;
        await writeGears(userId, ['Kept gear']);
        await expect(page.getByText('Kept gear')).toBeVisible();
        const hasGear = async () =>
            (await readLocalDocuments(page)).some((row) =>
                row.includes('Kept gear'),
            );
        await expect.poll(hasGear).toBe(true);

        await page.goto('/terms/en');
        await page.evaluate(
            () =>
                new Promise((resolve) => {
                    const request = indexedDB.open('firebaseLocalStorageDb');
                    request.onsuccess = () => {
                        const store = request.result
                            .transaction('firebaseLocalStorage', 'readwrite')
                            .objectStore('firebaseLocalStorage');
                        store.clear().onsuccess = resolve;
                    };
                }),
        );
        await page.goto('/');
        await expect(
            page.getByRole('button', { name: /Sign in with Google/i }).first(),
        ).toBeVisible();
        await page.waitForTimeout(1000);
        expect(await hasGear()).toBe(true);
        expect(await getUserId(page)).toBe(userId);
    });

    test('asks before signing out loses changes', async ({ page, context }) => {
        await signInWithEmulator(page);
        await page.goto('/trips');
        await context.route(`${FIRESTORE}/**`, (route) => route.abort());
        await page
            .getByRole('button', { name: /Create Trip/i })
            .first()
            .click();
        const dialog = page.locator('[role="dialog"][data-state="open"]');
        await dialog
            .locator('.form-field', { hasText: /^Name/ })
            .locator('input')
            .first()
            .fill('Unsent Trip');
        await dialog.getByRole('button', { name: /^Create$/ }).click();
        await page.waitForTimeout(1000);
        // the change waits on the device
        await page.goto('/trips');
        await expect(page.getByText('Unsent Trip').first()).toBeVisible();

        const signOut = async () => {
            await page
                .locator('button[aria-controls="user-menu"]:visible')
                .click();
            await page.getByRole('button', { name: /Sign Out/i }).click();
        };
        const confirm = page.getByRole('dialog', {
            name: 'Some changes are not saved yet',
        });
        await signOut();
        await confirm.getByRole('button', { name: 'Cancel' }).click();
        await expect(page.getByText('Unsent Trip').first()).toBeVisible();

        // saved once there is a connection, so nothing to ask
        await context.unroute(`${FIRESTORE}/**`);
        await page.goto('/trips');
        await expect(page.getByText('Unsent Trip').first()).toBeVisible();
        await signOut();
        await expect(
            page.getByRole('button', { name: /Sign in with Google/i }).first(),
        ).toBeVisible({ timeout: 15_000 });
        await expect(confirm).toBeHidden();
    });

    test('a phone does not wait for the Google sign-in code', async ({
        page,
        browser,
    }) => {
        await signInWithEmulator(page);
        await expect.poll(() => getUserId(page)).toBeTruthy();
        const userId = (await getUserId(page))!;
        await writeGears(userId, ['Phone gear']);
        await expect(page.getByText('Phone gear')).toBeVisible();

        const { defaultBrowserType: _, ...iPhone } = devices['iPhone 15'];
        const context = await browser.newContext({
            ...iPhone,
            locale: 'en-US',
            storageState: await page
                .context()
                .storageState({ indexedDB: true }),
        });
        const phone = await context.newPage();
        const requests: string[] = [];
        // never answers
        await context.route('https://apis.google.com/**', (route) => {
            requests.push(route.request().url());
        });
        await phone.goto('/gears');
        await expect(phone.getByText('Phone gear')).toBeVisible();
        expect(requests).toEqual([]);

        await context.close();

        // for a visitor, it is ready before the button is pressed
        const visitorContext = await browser.newContext({
            ...iPhone,
            locale: 'en-US',
        });
        const visitor = await visitorContext.newPage();
        const request = visitor.waitForRequest('https://apis.google.com/**');
        await visitor.goto('/');
        await request;
        await visitorContext.close();
    });
});
