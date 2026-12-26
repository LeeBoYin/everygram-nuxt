import { expect, test, type Page } from '@playwright/test';
import { isEmulatorRunning, signInWithEmulator } from './emulator';

const FIRESTORE = 'http://127.0.0.1:8080';
const DOCUMENTS = `${FIRESTORE}/v1/projects/demo-everygram/databases/(default)/documents`;
const asAdmin = { Authorization: 'Bearer owner' };

/** Reads and writes like another device would */
const read = async (path: string) => {
    const response = await fetch(`${DOCUMENTS}/${path}`, { headers: asAdmin });
    return response.ok ? (await response.json()).fields : undefined;
};
const writeField = async (path: string, field: string, value: string) => {
    const response = await fetch(
        `${DOCUMENTS}/${path}?updateMask.fieldPaths=${field}`,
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
const getUserId = (page: Page) =>
    page.evaluate(() => localStorage.getItem('everygram_local_data_owner')!);
/** The copy for earlier versions of the app */
const readUserGears = async (page: Page) =>
    ((await read(`userGears/${await getUserId(page)}`))?.gears?.mapValue
        .fields ?? {}) as Record<string, any>;
const findGearId = async (page: Page, name: string) =>
    Object.entries(await readUserGears(page)).find(
        ([, gear]) => gear.mapValue.fields.name.stringValue === name,
    )?.[0];

const getPanel = (page: Page) => page.locator('.form-panel[data-state="open"]');
const getField = (page: Page, name: string) =>
    getPanel(page).locator(`[data-field="${name}"]`);
const getInput = (page: Page, name: string) =>
    getField(page, name)
        .locator(':is(input, textarea):not(.field-stop)')
        .first();
const getValue = (page: Page, name: string) =>
    getPanel(page).locator(`[data-value="${name}"]`);
const getCard = (page: Page, name: string) =>
    page.locator('.gear-card-horizontal', { hasText: name });
const saveNew = async (page: Page, name: string) => {
    await getInput(page, 'name').fill(name);
    await getPanel(page)
        .getByRole('button', { name: 'Save', exact: true })
        .click();
};
const createGear = async (page: Page, name: string) => {
    await page
        .getByRole('button', { name: 'Create Gear', exact: true })
        .first()
        .click();
    await saveNew(page, name);
    await expect(getPanel(page)).toHaveCount(0);
};
/** On desktop, a field is saved when it is left */
const editField = async (page: Page, field: string, value: string) => {
    await getValue(page, field).click();
    await getInput(page, field).fill(value);
    await page.keyboard.press('Escape');
    await expect(getValue(page, field)).toContainText(value);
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

test.describe('Gears without a connection (Firebase Emulators)', () => {
    test.beforeAll(async () => {
        const isRunning = await isEmulatorRunning();
        if (process.env.REQUIRE_EMULATOR === 'true') {
            expect(isRunning).toBe(true);
        }
        test.skip(!isRunning, 'Firebase Emulators are not running');
    });
    test.beforeEach(async ({ page }) => {
        await signInWithEmulator(page);
    });

    test('creates, edits and archives, and syncs all of it later', async ({
        page,
    }) => {
        await createGear(page, 'Old Tent');
        await createGear(page, 'Quilt');
        const tentId = (await findGearId(page, 'Old Tent'))!;
        const quiltId = (await findGearId(page, 'Quilt'))!;

        await page.context().setOffline(true);
        await createGear(page, 'Offline Stove');
        await expect(getCard(page, 'Offline Stove')).toBeVisible();
        await getCard(page, 'Offline Stove').click();
        await editField(page, 'description', 'Written on the way');
        await getCard(page, 'Old Tent').click();
        await editField(page, 'name', 'Patched Tent');
        await getCard(page, 'Quilt')
            .locator('button[aria-haspopup="true"]')
            .last()
            .click();
        await page
            .getByRole('menuitem', { name: 'Archive', exact: true })
            .click();
        const dialog = page.getByRole('dialog', { name: /Archive/ });
        await dialog.getByRole('combobox').click();
        await page.getByRole('option', { name: 'Sold' }).click();
        await dialog.getByRole('button', { name: /^Archive/ }).click();
        await expect(getCard(page, 'Quilt')).toHaveCount(0);
        await expect(page.getByText('Edits to sync: 4')).toBeVisible();
        expect((await read(`gear/${tentId}`)).name.stringValue).toBe(
            'Old Tent',
        );

        await page.context().setOffline(false);
        await expect.poll(() => countEdits(page), { timeout: 30_000 }).toBe(0);
        const stoveId = (await findGearId(page, 'Offline Stove'))!;
        const userGears = await readUserGears(page);
        for (const [id, field, value] of [
            [stoveId, 'description', 'Written on the way'],
            [tentId, 'name', 'Patched Tent'],
            [quiltId, 'archiveReason', 'sold'],
        ] as const) {
            const gear = await read(`gear/${id}`);
            expect(gear[field].stringValue).toBe(value);
            const copy = userGears[id].mapValue.fields;
            expect(copy[field].stringValue).toBe(value);
        }
        expect((await read(`gear/${quiltId}`)).archived).toBeTruthy();
        await expect(page.getByText(/not synced/)).toBeHidden();
    });

    test('a new gear is also added to the trip', async ({ page }) => {
        await page.goto('/trips');
        await page
            .getByRole('button', { name: /Create Trip/i })
            .first()
            .click();
        const dialog = page.locator('[role="dialog"][data-state="open"]');
        await dialog.locator('input').first().fill('Gear Trip');
        await dialog.getByRole('button', { name: /^Create$/ }).click();
        await page.getByText('Gear Trip').first().click();
        await expect(page).toHaveURL(/\/trip\/[^/]+$/);
        const tripId = page.url().split('/').at(-1)!;

        await page.context().setOffline(true);
        await page
            .locator('#__nuxt')
            .getByRole('button', { name: 'Create', exact: true })
            .first()
            .click();
        await saveNew(page, 'Trip Stove');
        await expect(getPanel(page)).toHaveCount(0);
        await expect(page.getByText('Trip Stove').first()).toBeVisible();

        await page.context().setOffline(false);
        await expect.poll(() => countEdits(page), { timeout: 30_000 }).toBe(0);
        const id = (await findGearId(page, 'Trip Stove'))!;
        expect((await read(`gear/${id}`)).name.stringValue).toBe('Trip Stove');
        const trip = await read(`trip/${tripId}`);
        expect(Object.keys(trip.gears.mapValue.fields)).toEqual([id]);
    });

    test('tells about edits of a gear that was deleted meanwhile', async ({
        page,
    }) => {
        await createGear(page, 'Gone Tent');
        await createGear(page, 'Kept Tent');
        const goneId = (await findGearId(page, 'Gone Tent'))!;
        const keptId = (await findGearId(page, 'Kept Tent'))!;
        await blockServer(page);
        await getCard(page, 'Gone Tent').click();
        await editField(page, 'description', 'Too late');
        await getCard(page, 'Kept Tent').click();
        await editField(page, 'description', 'In time');
        // both are written to the device, one after another
        await expect.poll(() => countEdits(page)).toBe(2);
        await page.waitForTimeout(4000);
        // closed before there is a connection again
        await page.goto('/terms/en');
        await fetch(`${DOCUMENTS}/gear/${goneId}`, {
            method: 'DELETE',
            headers: asAdmin,
        });
        await unblockServer(page);

        await page.goto('/gears');
        await expect(page.getByText('Edits not synced: 1')).toBeVisible({
            timeout: 30_000,
        });
        expect((await read(`gear/${keptId}`)).description.stringValue).toBe(
            'In time',
        );
        await page.getByRole('button', { name: 'View', exact: true }).click();
        const dialog = page.getByRole('dialog', {
            name: 'Edits that were not synced',
        });
        await expect(dialog).toContainText('Gone Tent');
        await expect(dialog).toContainText('This gear was deleted');
        await dialog.getByRole('button', { name: 'Discard' }).click();
        await expect(dialog).toBeHidden();
        expect(await countEdits(page)).toBe(0);
    });

    test('a refused gear can be saved again', async ({ page }) => {
        await createGear(page, 'Other Tent');
        // as if the server had refused it after the app was closed
        const id = `refused${Date.now()}`;
        await page.evaluate((docId) => {
            const userId = localStorage.getItem('everygram_local_data_owner');
            const edit = {
                userId,
                type: 'gear',
                docId,
                title: 'Lost Tent',
                appVersion: 'test',
            };
            const items = [
                {
                    ...edit,
                    id: '1-a',
                    isNew: true,
                    changes: [
                        { path: 'name', value: 'Lost Tent' },
                        { path: 'weight', value: 900 },
                        { path: 'category', value: 'shelter' },
                    ],
                },
                {
                    ...edit,
                    id: '2-a',
                    changes: [{ path: 'description', value: 'Found' }],
                },
            ];
            for (const item of items) {
                localStorage.setItem(
                    `everygram_pending_edit:${userId}:${item.id}`,
                    JSON.stringify(item),
                );
            }
        }, id);
        await page.reload();
        await page.getByRole('button', { name: 'View', exact: true }).click();
        const dialog = page.getByRole('dialog', {
            name: 'Edits that were not synced',
        });
        await dialog.getByRole('button', { name: 'Try Again' }).click();
        await expect(dialog).toBeHidden();
        await expect(getCard(page, 'Lost Tent')).toBeVisible();
        const gear = await read(`gear/${id}`);
        expect(gear.description.stringValue).toBe('Found');
        expect(gear.role.mapValue.fields).toEqual({
            [await getUserId(page)]: { stringValue: 'owner' },
        });
        expect(await countEdits(page)).toBe(0);
    });

    test('works in the sheets of a phone too', async ({ page }) => {
        await createGear(page, 'Phone Tent');
        const id = (await findGearId(page, 'Phone Tent'))!;
        await page.setViewportSize({ width: 390, height: 844 });
        await page.context().setOffline(true);

        await getCard(page, 'Phone Tent').click();
        await getPanel(page)
            .getByRole('button', { name: 'Edit', exact: true })
            .click();
        await getInput(page, 'name').fill('Renamed Tent');
        await getPanel(page)
            .getByRole('button', { name: 'Save', exact: true })
            .click();
        await expect(getValue(page, 'name')).toHaveText('Renamed Tent');
        await expect(getPanel(page)).not.toContainText("Couldn't save");
        await page.goBack();
        await expect(getPanel(page)).toHaveCount(0);

        await page
            .getByRole('button', { name: 'Create Gear', exact: true })
            .first()
            .click();
        await saveNew(page, 'Phone Stove');
        await page
            .getByRole('button', { name: 'Save & Close', exact: true })
            .click();
        await expect(getPanel(page)).toHaveCount(0);
        await expect(getCard(page, 'Phone Stove')).toBeVisible();
        await expect(page.getByText('Edits to sync: 2')).toBeVisible();

        await page.context().setOffline(false);
        await expect.poll(() => countEdits(page), { timeout: 30_000 }).toBe(0);
        expect((await read(`gear/${id}`)).name.stringValue).toBe(
            'Renamed Tent',
        );
        expect(await findGearId(page, 'Phone Stove')).toBeTruthy();
    });

    test('a photo needs a connection, the rest does not', async ({ page }) => {
        // loads the form and what encodes a photo: a real build stores both on
        // the device, the development server does not
        await page
            .getByRole('button', { name: 'Create Gear', exact: true })
            .first()
            .click();
        await getField(page, 'photo')
            .locator('input[type="file"]')
            .setInputFiles('public/favicon-96x96.png');
        await expect(
            getField(page, 'photo').locator('.image-upload-box').first(),
        ).toHaveCSS('background-image', /blob:/);
        await getField(page, 'photo').locator('.cursor-pointer').last().click();
        await saveNew(page, 'Online Tent');
        await expect(getPanel(page)).toHaveCount(0);
        await page.context().setOffline(true);
        await page
            .getByRole('button', { name: 'Create Gear', exact: true })
            .first()
            .click();
        await getField(page, 'photo')
            .locator('input[type="file"]')
            .setInputFiles('public/favicon-96x96.png');
        await saveNew(page, 'Photo Tent');
        await expect(
            page.getByText("Photos can't be saved offline").first(),
        ).toBeVisible();
        expect(await countEdits(page)).toBe(0);
        await getField(page, 'photo').locator('.cursor-pointer').last().click();
        await saveNew(page, 'Photo Tent');
        await expect(getPanel(page)).toHaveCount(0);
        await expect(getCard(page, 'Photo Tent')).toBeVisible();
        await page.context().setOffline(false);
        await expect.poll(() => countEdits(page), { timeout: 30_000 }).toBe(0);
        expect(await findGearId(page, 'Photo Tent')).toBeTruthy();
    });

    test('the form only saves what was changed', async ({ page }) => {
        await createGear(page, 'Form Tent');
        const id = (await findGearId(page, 'Form Tent'))!;
        await page.setViewportSize({ width: 390, height: 844 });
        await getCard(page, 'Form Tent').click();
        await getPanel(page)
            .getByRole('button', { name: 'Edit', exact: true })
            .click();
        await expect(getInput(page, 'name')).toHaveValue('Form Tent');
        await writeField(`gear/${id}`, 'description', 'From another device');
        await saveNew(page, 'Form Name');
        await expect
            .poll(async () => (await read(`gear/${id}`)).name.stringValue)
            .toBe('Form Name');
        expect((await read(`gear/${id}`)).description.stringValue).toBe(
            'From another device',
        );
    });
});

test('a new account sees its gears without writing anything (Firebase Emulators)', async ({
    page,
}) => {
    test.skip(
        !(await isEmulatorRunning()),
        'Firebase Emulators are not running',
    );
    await page.route(/:commit/, (route) => route.abort());
    await signInWithEmulator(page);
    await expect(
        page.getByRole('button', { name: 'Create Gear', exact: true }).first(),
    ).toBeVisible({ timeout: 45_000 });
});
