import { test, expect, type Page, type Locator } from '@playwright/test';
import {
    AUTH_EMULATOR_URL,
    isEmulatorRunning,
    signInWithEmulator,
} from './emulator';

const MOBILE = { width: 390, height: 844 };

const getPanel = (page: Page) => page.locator('.form-panel[data-state="open"]');
const getField = (page: Page, name: string) =>
    getPanel(page).locator(`[data-field="${name}"]`);
const getInput = (page: Page, name: string) =>
    getField(page, name).locator('input').first();
const clickButton = (page: Page, name: string) =>
    getPanel(page).getByRole('button', { name, exact: true }).click();
const getConfirm = (page: Page) =>
    page
        .locator('[role="dialog"][data-state="open"]')
        .filter({ hasText: 'Discard unsaved changes?' });

const createTrip = async (page: Page) => {
    await page.goto('/trips');
    await page
        .getByRole('button', { name: /Create Trip/i })
        .first()
        .click();
    const tripDialog = page.locator('[role="dialog"][data-state="open"]');
    await tripDialog
        .locator('.form-field', { hasText: /^Name/ })
        .locator('input')
        .first()
        .fill('Panel Trip');
    await tripDialog.getByRole('button', { name: /^Create$/ }).click();
    await page.getByText('Panel Trip').click();
    await expect(page).toHaveURL(/\/trip\/[^/]+$/);
    return page.url();
};

test.describe('Gear panel (Firebase Emulators)', () => {
    test.beforeAll(async () => {
        if (await isEmulatorRunning()) return;
        if (process.env.REQUIRE_EMULATOR === 'true') {
            throw new Error(
                `Firebase Auth emulator not reachable at ${AUTH_EMULATOR_URL}. Run via \`npm run test:e2e\`.`,
            );
        }
        test.skip(true, 'Firebase Emulators not running.');
    });

    test('desktop: create several gears, URL, back, reload and unsaved prompt', async ({
        page,
    }) => {
        await signInWithEmulator(page);
        await page.goto('/gears');
        await page
            .getByRole('button', { name: /Create Gear/i })
            .first()
            .click();
        await expect(page).toHaveURL(/\/gears\?gear=new$/);
        await expect(getInput(page, 'name')).toBeFocused();

        // unchanged: browser back closes it right away
        await page.goBack();
        await expect(getPanel(page)).toHaveCount(0);
        await expect(page).toHaveURL(/\/gears$/);
        await page.goForward();
        await expect(getPanel(page)).toBeVisible();

        // a required name
        await clickButton(page, 'Save');
        await expect(getPanel(page)).toContainText('Name is a required field');

        // save and create next: keeps the category and the open details only
        await getInput(page, 'name').fill('Down Jacket');
        await getField(page, 'category').getByRole('combobox').click();
        await page.getByRole('option', { name: 'Clothing' }).click();
        await getPanel(page)
            .getByRole('button', { name: /^More Details/ })
            .click();
        await getInput(page, 'purchasedFrom').fill('Gift');
        await getInput(page, 'productUrl').fill('javascript:alert(1)');
        await clickButton(page, 'Save & Add Next');
        await expect(getField(page, 'productUrl')).toContainText(
            'valid web address',
        );
        await getInput(page, 'productUrl').fill('example.com/jacket');
        // typed last: must be committed although the field was never left
        await getInput(page, 'weight').click();
        await page.keyboard.type('320');
        await clickButton(page, 'Save & Add Next');
        await expect(getPanel(page)).toContainText('1 saved: Down Jacket');
        await expect(getInput(page, 'name')).toHaveValue('');
        await expect(getInput(page, 'name')).toBeFocused();
        await expect(getInput(page, 'weight')).toHaveValue('');
        await expect(getInput(page, 'purchasedFrom')).toHaveValue('');
        await expect(getField(page, 'category')).toContainText('Clothing');
        await expect(
            page.locator('.gear-card-horizontal', { hasText: 'Down Jacket' }),
        ).toContainText('320 g');

        // previously used sources are suggested
        await getInput(page, 'purchasedFrom').click();
        await page.getByRole('option', { name: 'Gift' }).click();
        await expect(getInput(page, 'purchasedFrom')).toHaveValue('Gift');

        // changed: every way out asks first
        await page.keyboard.press('Escape');
        await expect(getConfirm(page)).toBeVisible();
        await getConfirm(page)
            .getByRole('button', { name: 'Keep Editing' })
            .click();
        await expect(getInput(page, 'purchasedFrom')).toHaveValue('Gift');
        await page.goBack();
        await expect(getConfirm(page)).toBeVisible();
        await expect(page).toHaveURL(/gear=new/);
        await getConfirm(page).getByRole('button', { name: 'Discard' }).click();
        await expect(getPanel(page)).toHaveCount(0);
        await expect(page).toHaveURL(/\/gears$/);

        // opened from a category, survives a reload, Enter saves and closes
        await page
            .locator('#category-section-clothing')
            .getByRole('button', { name: 'Create Gear' })
            .click();
        await expect(page).toHaveURL(/gear=new&category=clothing/);
        await page.reload();
        await expect(getField(page, 'category')).toContainText('Clothing');
        await getInput(page, 'name').fill('Rain Jacket');
        await page.keyboard.press('Enter');
        await expect(getPanel(page)).toHaveCount(0);
        await expect(page).toHaveURL(/\/gears$/);
        await expect(page.getByText('Rain Jacket')).toBeVisible();

        // the page behind the drawer stays usable
        await page
            .getByRole('button', { name: /Create Gear/i })
            .first()
            .click();
        await expect(getPanel(page)).toBeVisible();
        await page.getByPlaceholder('Search Gears').first().fill('Rain');
        await expect(page.getByText('Down Jacket')).toHaveCount(0);
        await expect(getPanel(page)).toBeVisible();
        await getInput(page, 'name').fill('Not saved');
        await clickButton(page, 'Close');
        await getConfirm(page)
            .getByRole('button', { name: 'Keep Editing' })
            .click();
        await getInput(page, 'name').fill('');
        await clickButton(page, 'Cancel');
        await expect(getPanel(page)).toHaveCount(0);
    });

    test('desktop: selecting gears in a trip closes the panel first', async ({
        page,
    }) => {
        await signInWithEmulator(page);
        const tripUrl = await createTrip(page);
        const selector = page.getByRole('dialog', {
            name: 'Select Base Gears',
        });
        const clickSelect = () =>
            page
                .getByRole('button', { name: 'Add From Gears' })
                .first()
                .click();

        // nothing typed: switches right away
        await page.goto(`${tripUrl}?gear=new&section=gears`);
        await expect(getPanel(page)).toBeVisible();
        await clickSelect();
        await expect(selector).toBeVisible();
        await expect(getPanel(page)).toHaveCount(0);
        expect(page.url()).toBe(tripUrl);

        // unsaved content: keep editing, or discard and switch
        await page.goto(`${tripUrl}?gear=new&section=gears`);
        await getInput(page, 'name').fill('Not saved');
        await clickSelect();
        await getConfirm(page)
            .getByRole('button', { name: 'Keep Editing' })
            .click();
        await expect(getInput(page, 'name')).toHaveValue('Not saved');
        await expect(selector).toHaveCount(0);
        await clickSelect();
        await getConfirm(page).getByRole('button', { name: 'Discard' }).click();
        await expect(selector).toBeVisible();
        await expect(getPanel(page)).toHaveCount(0);
    });

    test('desktop: every other dialog of a trip closes the panel first', async ({
        page,
    }) => {
        // wide enough for the panel not to cover the buttons of the page
        await page.setViewportSize({ width: 2800, height: 1000 });
        await signInWithEmulator(page);
        const tripUrl = await createTrip(page);
        const main = page.locator('#__nuxt');
        const getDialog = (name: string) =>
            page.getByRole('dialog', { name, exact: true });
        const clickMenu = async (row: Locator, item: string) => {
            await row.locator('button[aria-haspopup="true"]').last().click();
            await page
                .getByRole('menuitem', { name: item, exact: true })
                .click();
        };

        await page.goto(`${tripUrl}?gear=new&section=gears`);
        await getInput(page, 'name').fill('Tarp');
        await clickButton(page, 'Save');
        await expect(getPanel(page)).toHaveCount(0);
        await main
            .getByRole('button', { name: 'Create', exact: true })
            .nth(1)
            .click();
        const consumableDialog = getDialog('Create Consumable');
        await consumableDialog.locator('input').first().fill('Water');
        await consumableDialog
            .getByRole('button', { name: /^(Create|Save)$/ })
            .click();
        await expect(consumableDialog).toHaveCount(0);

        const getRow = (name: string) =>
            main.getByRole('row').filter({ hasText: name });
        const header = main
            .locator('div')
            .filter({ has: page.getByRole('heading', { level: 1 }) })
            .last()
            .locator(
                'xpath=ancestor-or-self::div[.//button[@aria-haspopup]][1]',
            );
        const dialogs: [string, () => Promise<unknown>][] = [
            ['Edit Gear', () => clickMenu(getRow('Tarp'), 'Edit')],
            ['Edit Quantity', () => clickMenu(getRow('Tarp'), 'Edit Quantity')],
            ['Edit Consumable', () => clickMenu(getRow('Water'), 'Edit')],
            [
                'Create Consumable',
                () =>
                    main
                        .getByRole('button', { name: 'Create', exact: true })
                        .nth(1)
                        .click(),
            ],
            [
                'Edit Trip Information',
                () => clickMenu(header, 'Edit Trip Information'),
            ],
            ['Duplicate Trip', () => clickMenu(header, 'Duplicate Trip')],
        ];
        for (const [name, open] of dialogs) {
            await main
                .getByRole('button', { name: 'Create', exact: true })
                .first()
                .click();
            await expect(getPanel(page)).toBeVisible();
            await open();
            await expect(getDialog(name)).toBeVisible();
            await expect(getPanel(page)).toHaveCount(0);
            await page.keyboard.press('Escape');
            await expect(getDialog(name)).toHaveCount(0);
        }
    });

    test('mobile: create gears in a trip, retry after a failure', async ({
        page,
    }) => {
        await signInWithEmulator(page);
        const tripUrl = await createTrip(page);

        await page.setViewportSize(MOBILE);
        await page.goto(`${tripUrl}?gear=new&section=wornGears`);
        const box = (await getPanel(page).boundingBox())!;
        expect(box.width).toBe(MOBILE.width);
        await expect(getPanel(page).locator('header h2')).toHaveText(
            'Create Worn Gear',
        );

        // worn gears: wearable categories only
        await getField(page, 'category').getByRole('combobox').click();
        await expect(page.getByRole('option')).toHaveCount(4);
        await page.getByRole('option', { name: 'Clothing' }).click();

        // Enter moves on instead of saving
        await getInput(page, 'name').fill('Sun Hoody');
        await page.keyboard.press('Enter');
        await expect(getInput(page, 'weight')).toBeFocused();
        await page.keyboard.type('150');

        // the photo upload fails: the content stays, the next try completes it
        await getField(page, 'photo')
            .locator('input[type="file"]')
            .setInputFiles('public/favicon-96x96.png');
        await expect(
            getField(page, 'photo').locator('.image-upload-box'),
        ).toHaveAttribute('style', /blob:/);
        await page.route(/:9199\//, (route) =>
            route.fulfill({ status: 403, body: '{}' }),
        );
        await page.waitForTimeout(500); // compression
        await clickButton(page, 'Save & Add Next');
        await expect(getPanel(page).getByRole('alert')).toBeVisible();
        await expect(getInput(page, 'name')).toHaveValue('Sun Hoody');
        await expect(getInput(page, 'weight')).toHaveValue('150');
        await page.unroute(/:9199\//);
        await clickButton(page, 'Save & Add Next');
        await expect(getPanel(page)).toContainText('1 saved: Sun Hoody');
        await expect(
            getPanel(page).getByRole('button', { name: 'Close', exact: true }),
        ).toBeVisible();

        // one trip only: stays unchecked for the next one
        const checkbox = getPanel(page).getByRole('checkbox');
        await checkbox.click();
        await getInput(page, 'name').fill('Borrowed Cap');
        await clickButton(page, 'Save & Add Next');
        await expect(getPanel(page)).toContainText('2 saved: Borrowed Cap');
        await expect(checkbox).not.toBeChecked();

        // the prompt shows above the full screen page
        await getInput(page, 'name').fill('Not saved');
        await clickButton(page, 'Close');
        await getConfirm(page)
            .getByRole('button', { name: 'Keep Editing' })
            .click();
        await expect(getInput(page, 'name')).toHaveValue('Not saved');
        await clickButton(page, 'Close');
        await getConfirm(page).getByRole('button', { name: 'Discard' }).click();
        await expect(getPanel(page)).toHaveCount(0);
        expect(page.url()).toBe(tripUrl);
        await expect(page.getByText('Sun Hoody')).toHaveCount(1);
        await expect(page.getByText('Borrowed Cap')).toHaveCount(1);
        await expect(page.getByText('Not saved')).toHaveCount(0);

        await page.goto('/gears');
        await expect(page.getByText('Sun Hoody')).toHaveCount(1);
        await expect(page.getByText('Borrowed Cap')).toHaveCount(0);
    });
});
