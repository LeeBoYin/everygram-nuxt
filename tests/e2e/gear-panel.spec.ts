import { readFileSync } from 'node:fs';
import {
    test,
    expect,
    devices,
    type Page,
    type Locator,
} from '@playwright/test';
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
    getField(page, name)
        .locator(':is(input, textarea):not(.field-stop)')
        .first();
const clickButton = (page: Page, name: string) =>
    getPanel(page).getByRole('button', { name, exact: true }).click();
/** The text button: the handle of a sheet is named "Close" too. */
const clickClose = (page: Page) =>
    getPanel(page).locator('button', { hasText: 'Close' }).click();
/** On a phone, saving a new one asks which way. */
const saveNew = async (page: Page, name = 'Save & Close') => {
    await clickButton(page, 'Save');
    await page.getByRole('button', { name, exact: true }).click();
};
const getConfirm = (page: Page) =>
    page
        .locator('[role="dialog"][data-state="open"]')
        .filter({ hasText: 'Discard unsaved changes?' });

/** Until it is called without an id, the server refuses changes of the gear */
const refuseChanges = async (gearId?: string) => {
    const rules = readFileSync('firestore.rules', 'utf8');
    const rule =
        'allow update: if isOwner() && isRoleUnchanged() && hasValidGearFields()';
    expect(rules).toContain(rule);
    const content = gearId
        ? rules.replace(rule, `${rule} && gearID != '${gearId}'`)
        : rules;
    const response = await fetch(
        'http://127.0.0.1:8080/emulator/v1/projects/demo-everygram:securityRules',
        {
            method: 'PUT',
            body: JSON.stringify({
                rules: { files: [{ name: 'firestore.rules', content }] },
            }),
        },
    );
    expect(response.ok).toBe(true);
};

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

const openCreate = async (page: Page) => {
    await page.goto('/gears');
    await page
        .getByRole('button', { name: /Create Gear/i })
        .first()
        .click();
    await expect(getInput(page, 'name')).toBeFocused();
};
/** On desktop: the base gears, or the worn ones. */
const openCreateInTrip = async (page: Page, isWorn = false) => {
    await page
        .locator('#__nuxt')
        .getByRole('button', { name: 'Create', exact: true })
        .nth(isWorn ? 2 : 0)
        .click();
    await expect(getInput(page, 'name')).toBeFocused();
};
const createGear = async (page: Page, name: string, category?: string) => {
    await openCreate(page);
    await getInput(page, 'name').fill(name);
    if (category) {
        await getField(page, 'category').getByRole('combobox').click();
        await page.getByRole('option', { name: category }).click();
    }
    if (page.viewportSize()!.width < 1024) await saveNew(page);
    else await clickButton(page, 'Save');
    await expect(getPanel(page)).toHaveCount(0);
};
const getCard = (page: Page, name: string) =>
    page.locator('.gear-card-horizontal', { hasText: name });
const getChip = (page: Page) => page.locator('.status-chip');
/** The chip of the change before still takes clicks while it fades out. */
const clickUndo = async (page: Page) => {
    await expect(page.locator('.status-chip-leave-active')).toHaveCount(0);
    await getChip(page).getByRole('button', { name: 'Undo' }).click();
};
const getValue = (page: Page, name: string) =>
    getPanel(page).locator(`[data-value="${name}"]`);
/** On desktop: turns a field into an input. */
const editField = async (page: Page, name: string) => {
    await getValue(page, name).click();
    await expect(getField(page, name)).toBeVisible();
};
/** Menus and prompts still take taps and keys while they fade out. */
const waitForOnlyPanel = (page: Page) =>
    expect(page.locator('[role="dialog"][data-state]')).toHaveCount(1);
const openMenu = (row: Locator) =>
    row.locator('button[aria-haspopup="true"]').last().click();
const clickMenuItem = (page: Page, name: string) =>
    page.getByRole('menuitem', { name, exact: true }).click();

/** Drags one finger, as `page.mouse` doesn't send touch events. */
const swipe = async (
    page: Page,
    from: [number, number],
    to: [number, number],
) => {
    const client = await page.context().newCDPSession(page);
    const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', at?: number) =>
        client.send('Input.dispatchTouchEvent', {
            type,
            touchPoints:
                at === undefined
                    ? []
                    : [
                          {
                              x: from[0] + (to[0] - from[0]) * at,
                              y: from[1] + (to[1] - from[1]) * at,
                          },
                      ],
        });
    await send('touchStart', 0);
    for (let step = 1; step <= 10; step++) {
        await send('touchMove', step / 10);
        await page.waitForTimeout(16);
    }
    await send('touchEnd');
};

/**
 * Presses the next button above the iOS keyboard: WebKit only stops at text
 * fields that aren't read-only, and skips the ones that are out of view.
 */
const pressIOSNext = (page: Page) =>
    page.evaluate(() => {
        const fields = [
            ...document.querySelectorAll<HTMLInputElement>(
                '.form-panel input:not([type="file"]), .form-panel textarea',
            ),
        ].filter((field) => field.tabIndex >= 0);
        const index = fields.indexOf(
            document.activeElement as HTMLInputElement,
        );
        const next = fields.slice(index + 1).find((field) => {
            const { x, y, width, height } = field.getBoundingClientRect();
            return (
                !field.readOnly &&
                document.elementFromPoint(x + width / 2, y + height / 2) ===
                    field
            );
        });
        next?.focus();
    });
const getFocusedField = (page: Page) =>
    page.evaluate(
        () =>
            document.activeElement?.closest<HTMLElement>('[data-field]')
                ?.dataset.field,
    );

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
    test.afterEach(({}, { status, expectedStatus }) =>
        // a test may have stopped in between
        status === expectedStatus ? undefined : refuseChanges(),
    );

    test('desktop: create several gears, back and unsaved prompt', async ({
        page,
    }) => {
        await signInWithEmulator(page);
        // in-app, so that going back doesn't load the page again
        await page.goto('/trips');
        await page.locator('a[href$="/gears"]').first().click();
        await expect(page).toHaveURL(/\/gears$/);
        // exact: the page of trips has a button that only leads here
        await page
            .getByRole('button', { name: 'Create Gear', exact: true })
            .first()
            .click();
        await expect(page).toHaveURL(/\/gears$/);
        await expect(getInput(page, 'name')).toBeFocused();
        const box = (await getPanel(page).boundingBox())!;
        const { width } = page.viewportSize()!;
        expect(box.x + box.width / 2).toBeCloseTo(width / 2, 0);

        // unchanged: a click on the backdrop closes right away
        await page.mouse.click(5, 300);
        await expect(getPanel(page)).toHaveCount(0);
        await page
            .getByRole('button', { name: /Create Gear/i })
            .first()
            .click();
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
        await expect(page).toHaveURL(/\/gears$/);
        await expect(getInput(page, 'purchasedFrom')).toHaveValue('Gift');
        await getConfirm(page)
            .getByRole('button', { name: 'Keep Editing' })
            .click();
        await waitForOnlyPanel(page);
        await page.keyboard.press('Escape');
        await getConfirm(page).getByRole('button', { name: 'Discard' }).click();
        await expect(getPanel(page)).toHaveCount(0);
        await expect(page).toHaveURL(/\/gears$/);

        // opened from a category, Enter saves and closes
        await page
            .locator('#category-section-clothing')
            .getByRole('button', { name: 'Create Gear' })
            .click();
        await expect(getField(page, 'category')).toContainText('Clothing');
        await getInput(page, 'name').fill('Rain Jacket');
        await page.keyboard.press('Enter');
        await expect(getPanel(page)).toHaveCount(0);
        await expect(page).toHaveURL(/\/gears$/);
        await expect(getChip(page)).toHaveText('Rain Jacket added');
        await expect(getCard(page, 'Rain Jacket')).toBeVisible();
    });

    test('desktop: create a gear with only the keyboard', async ({ page }) => {
        await signInWithEmulator(page);
        await openCreate(page);
        await getInput(page, 'name').fill('Tent');

        // the list opens, and another Tab goes on or back without a choice
        const options = page.getByRole('option');
        const category = getField(page, 'category').getByRole('combobox');
        await page.keyboard.press('Tab');
        await expect(options.first()).toBeVisible();
        await page.keyboard.press('Shift+Tab');
        await expect(getInput(page, 'name')).toBeFocused();
        await page.keyboard.press('Tab');
        await expect(options.first()).toBeVisible();
        await page.keyboard.press('Tab');
        await expect(getInput(page, 'weight')).toBeFocused();
        await page.keyboard.type('900');
        await expect(category).toContainText('Select a Category', {
            ignoreCase: true,
        });
        await page.keyboard.press('Shift+Tab');
        await options.first().waitFor();
        await page.keyboard.press('ArrowDown');
        await page.keyboard.press('Enter');
        await expect(options).toHaveCount(0);
        await expect(category).toBeFocused();
        await expect(category).not.toContainText('Select', {
            ignoreCase: true,
        });
        // the chosen one is checked; a click opens it as before
        await category.click();
        await expect(
            page.getByRole('option', { selected: true }).locator('svg').last(),
        ).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(getPanel(page)).toHaveCount(1);

        // the calendar
        await getPanel(page).getByRole('button', { name: /More/ }).click();
        await getInput(page, 'price').focus();
        await page.keyboard.press('Tab');
        await page.locator('[data-reka-calendar-cell-trigger]:focus').waitFor();
        await page.keyboard.press('Enter');
        await expect(getInput(page, 'acquiredDate')).toHaveValue(/^\d{4}-/);
        await expect(
            page.locator('[data-reka-calendar-cell-trigger]'),
        ).toHaveCount(0);

        // Tab goes through all fields, and opens the rest of them
        await getPanel(page).getByRole('button', { name: /More/ }).click();
        await getInput(page, 'name').focus();
        const calendar = page.locator('[data-reka-calendar-cell-trigger]');
        await page.keyboard.press('Tab');
        await expect(options.first()).toBeVisible();
        for (const field of ['weight', 'brand', 'description']) {
            await page.keyboard.press('Tab');
            await expect(getInput(page, field)).toBeFocused();
        }
        await page.keyboard.press('Tab');
        await page.keyboard.press('Tab');
        await expect(getInput(page, 'price')).toBeFocused();
        await page.keyboard.press('Tab');
        await calendar.and(page.locator(':focus')).waitFor();
        for (const field of ['purchasedFrom', 'productUrl', 'privateNote']) {
            await page.keyboard.press('Tab');
            await expect(getInput(page, field)).toBeFocused();
        }
        await page.keyboard.press('Shift+Tab');
        await page.keyboard.press('Shift+Tab');
        await expect(getInput(page, 'purchasedFrom')).toBeFocused();
        await clickButton(page, 'Save');
        await expect(getCard(page, 'Tent')).toHaveCount(1);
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

        await openCreateInTrip(page);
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
            ['Edit Consumable', () => clickMenu(getRow('Water'), 'Edit')],
            [
                'Create Consumable',
                () =>
                    main
                        .getByRole('button', { name: 'Create', exact: true })
                        .nth(1)
                        .click(),
            ],
            ['Duplicate Trip', () => clickMenu(header, 'Duplicate Trip')],
        ];
        for (const [name, open] of dialogs) {
            await getRow('Tarp').click();
            await expect(getPanel(page)).toBeVisible();
            await open();
            await expect(getDialog(name)).toBeVisible();
            await expect(
                getPanel(page).filter({ hasText: 'Tarp' }),
            ).toHaveCount(0);
            await expect(page).toHaveURL(tripUrl);
            await page.keyboard.press('Escape');
            await expect(getDialog(name)).toHaveCount(0);
        }
    });

    test('create consumables like gears', async ({ page }) => {
        await signInWithEmulator(page);
        await createTrip(page);
        const main = page.locator('#__nuxt');
        const openConsumable = () =>
            main
                .getByRole('button', { name: 'Create', exact: true })
                .nth(1)
                .click();
        const getRow = (name: string) =>
            main.getByRole('row').filter({ hasText: name });

        // Tab goes through all fields, and opens the list
        await openConsumable();
        await expect(getInput(page, 'name')).toBeFocused();
        await clickButton(page, 'Save');
        await expect(getField(page, 'name').locator('small')).toBeVisible();
        await page.keyboard.type('Water');
        await page.keyboard.press('Tab');
        await page.keyboard.type('500');
        await page.keyboard.press('Tab');
        await expect(getInput(page, 'quantity')).toBeFocused();
        await page.keyboard.type('2');
        await page.keyboard.press('Tab');
        await page.getByRole('option', { name: 'Food' }).waitFor();
        await page.getByRole('option', { name: 'Drinks' }).click();

        // the next one keeps the category
        await clickButton(page, 'Save & Add Next');
        await expect(getPanel(page)).toContainText('1 saved: Water');
        await expect(getInput(page, 'name')).toHaveValue('');
        await expect(getInput(page, 'name')).toBeFocused();
        await expect(getInput(page, 'quantity')).toHaveValue('');
        await expect(getField(page, 'category')).toContainText('Drinks');

        // closing asks about what was typed
        await page.keyboard.type('Tea');
        await page.keyboard.press('Escape');
        await getConfirm(page)
            .getByRole('button', { name: 'Keep Editing' })
            .click();
        await getInput(page, 'name').press('Enter');
        await expect(getPanel(page)).toHaveCount(0);
        await expect(getChip(page)).toHaveText('Tea added');
        await expect(getRow('Tea')).toBeVisible();
        await expect(getRow('Water')).toContainText('1 kg'); // 2 × 500 g

        // on a phone: a sheet, also for the categories
        await openConsumable();
        await page.setViewportSize(MOBILE);
        await expect
            .poll(async () => (await getPanel(page).boundingBox())?.width)
            .toBe(MOBILE.width);
        await expect(getPanel(page)).toHaveClass(/form-panel--sheet/);
        await getInput(page, 'name').fill('Rice');
        await getInput(page, 'category').click();
        await page
            .locator('.field-sheet')
            .getByRole('option', { name: 'Food' })
            .click();
        await expect(getInput(page, 'category')).toHaveValue('Food');
        await saveNew(page);
        await expect(getPanel(page)).toHaveCount(0);
        await page.setViewportSize({ width: 1440, height: 900 });

        // editing: the same, without a next one
        const editRice = () => getRow('Rice').click();
        await editRice();
        await expect(getPanel(page)).toContainText('Edit Consumable');
        await expect(
            getPanel(page).getByRole('button', { name: 'Save & Add Next' }),
        ).toHaveCount(0);
        await expect(getField(page, 'category')).toContainText('Food');
        await getInput(page, 'name').fill('Rice Ball');
        await page.keyboard.press('Escape');
        await getConfirm(page).getByRole('button', { name: 'Discard' }).click();
        await expect(getPanel(page)).toHaveCount(0);
        await getRow('Rice').press('Enter'); // must not save it right away
        await expect(getInput(page, 'name')).toHaveValue('Rice');
        await page.setViewportSize(MOBILE);
        await expect(getPanel(page)).toHaveClass(/form-panel--sheet/);
        await getInput(page, 'name').fill('Rice Ball');
        await clickButton(page, 'Save');
        await expect(getPanel(page)).toHaveCount(0);
        await expect(getChip(page)).toHaveText('Saved');
        await page.setViewportSize({ width: 1440, height: 900 });
        await expect(getRow('Rice Ball')).toBeVisible();
    });

    test('mobile: create gears in a trip, retry after a failure', async ({
        page,
    }) => {
        await signInWithEmulator(page);
        const tripUrl = await createTrip(page);

        await openCreateInTrip(page, true);
        await page.setViewportSize(MOBILE); // keeps the form open
        await expect
            .poll(async () => (await getPanel(page).boundingBox())?.width)
            .toBe(MOBILE.width);
        await expect(getPanel(page).locator('header h2')).toHaveText(
            'Create Worn Gear',
        );

        // worn gears can be of any category
        await getField(page, 'category').getByRole('combobox').click();
        await expect(page.getByRole('option')).toHaveCount(11);
        // only iPhones have these buttons above their keyboard
        await expect(
            getPanel(page).getByRole('button', { name: 'Next Field' }),
        ).toHaveCount(0);
        await page.getByRole('option', { name: 'Clothing' }).click();
        await expect(page.getByRole('option')).toHaveCount(0);
        await expect(getInput(page, 'category')).toHaveValue('Clothing');

        // Enter moves on instead of saving
        await getInput(page, 'name').fill('Sun Hoody');
        await page.keyboard.press('Enter');
        await expect(getInput(page, 'category')).toBeFocused();
        await getInput(page, 'weight').focus();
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
        // saved before the photo is ready: waits for it
        await saveNew(page, 'Save & Add Next');
        await expect(getPanel(page).getByRole('alert')).toBeVisible();
        await expect(getInput(page, 'name')).toHaveValue('Sun Hoody');
        await expect(getInput(page, 'weight')).toHaveValue('150');
        await page.unroute(/:9199\//);
        await saveNew(page, 'Save & Add Next');
        await expect(getPanel(page)).toContainText('1 saved: Sun Hoody');
        await expect(
            getPanel(page).locator('button', { hasText: 'Close' }),
        ).toBeVisible();

        // one trip only: stays unchecked for the next one
        const checkbox = getPanel(page).getByRole('checkbox');
        await checkbox.click();
        await getInput(page, 'name').fill('Borrowed Cap');
        await saveNew(page, 'Save & Add Next');
        await expect(getPanel(page)).toContainText('2 saved: Borrowed Cap');
        await expect(checkbox).not.toBeChecked();

        // the prompt shows above the full screen page
        await getInput(page, 'name').fill('Not saved');
        await clickClose(page);
        await getConfirm(page)
            .getByRole('button', { name: 'Keep Editing' })
            .click();
        await expect(getInput(page, 'name')).toHaveValue('Not saved');
        await clickClose(page);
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

    test('iPhone: keyboard, swipe back and the page behind', async ({
        browser,
    }) => {
        const { userAgent, viewport } = devices['iPhone 13']!;
        const context = await browser.newContext({
            userAgent,
            viewport,
            hasTouch: true,
        });
        const page = await context.newPage();
        await signInWithEmulator(page);
        const tripUrl = await createTrip(page);
        const { width, height } = viewport;

        // Opened from a menu: a field has the focus from the tap on, which
        // opens the keyboard, until the name takes it over.
        await page.evaluate(() => {
            const log: string[] = [];
            Object.assign(window, { focusLog: log });
            const check = () => {
                const { activeElement } = document;
                const name = activeElement?.closest('[data-field]')
                    ? 'name'
                    : (activeElement?.tagName ?? '');
                if (log.at(-1) !== name) log.push(name);
                requestAnimationFrame(check);
            };
            document.addEventListener('click', (event) => {
                if (!(event.target as Element).closest('[role="dialog"]'))
                    return;
                log.length = 0;
                check();
            });
        });
        await page
            .getByText('Gear', { exact: true })
            .locator('xpath=following::button[@aria-haspopup][1]')
            .tap();
        await page
            .locator('[role="dialog"]')
            .getByText('Create Gear', { exact: true })
            .tap();
        await expect(getInput(page, 'name')).toBeFocused();
        expect(
            await page.evaluate(
                () => (window as unknown as { focusLog: string[] }).focusLog,
            ),
        ).toEqual(['INPUT', 'name']);
        await expect(page.locator('body > input')).toHaveCount(0);

        // The next buttons reach every text field with the keyboard open. The
        // categories have no keyboard, so they have their own.
        await page.setViewportSize({ width, height: 400 });
        await getPanel(page)
            .getByRole('button', { name: /^More Details/ })
            .tap();
        await getInput(page, 'name').focus();
        const pressOwnNext = () =>
            getPanel(page).getByRole('button', { name: 'Next Field' }).tap();
        const order: (string | undefined)[] = [];
        for (let i = 0; i < 9; i++) {
            await (order.at(-1) === 'category'
                ? pressOwnNext()
                : pressIOSNext(page));
            order.push(await getFocusedField(page));
            await page.waitForTimeout(400); // sheet and scrolling
        }
        expect(order).toEqual([
            'category',
            'weight',
            'brand',
            'description',
            'price',
            'acquiredDate',
            'purchasedFrom',
            'productUrl',
            'privateNote',
        ]);

        // reached with the buttons: choosing goes on to the next field
        await getInput(page, 'name').focus();
        await pressIOSNext(page);
        await page.getByRole('option', { name: 'Shelter' }).tap();
        await expect(getInput(page, 'category')).toHaveValue('Shelter');
        await expect(getInput(page, 'weight')).toBeFocused();
        await page.setViewportSize({ width, height });

        // the keyboard makes the form smaller after a field got the focus
        const isInView = () =>
            page.evaluate(() => {
                const field = document.activeElement!.getBoundingClientRect();
                const body = document
                    .querySelector('.form-panel__body')!
                    .getBoundingClientRect();
                return field.top >= body.top && field.bottom <= body.bottom;
            });
        for (const name of ['description', 'price', 'productUrl']) {
            await page.setViewportSize({ width, height });
            await getInput(page, name).focus();
            await page.setViewportSize({ width, height: 360 });
            await expect.poll(isInView).toBe(true);
        }
        await page.setViewportSize({ width, height });

        // reached by tapping: choosing only closes the options
        await getInput(page, 'category').tap();
        await page.getByRole('option', { name: 'Clothing' }).tap();
        await expect(getInput(page, 'category')).toHaveValue('Clothing');
        await expect(getInput(page, 'category')).toBeFocused();

        // the date uses the calendar of the phone
        const dateInput = getInput(page, 'acquiredDate');
        await expect(dateInput).toHaveAttribute('type', 'date');
        await expect(getField(page, 'acquiredDate')).toContainText(
            'yyyy-mm-dd',
        );
        await dateInput.fill('2026-03-15');
        await expect(dateInput).toHaveValue('2026-03-15');
        await expect(getField(page, 'acquiredDate')).not.toContainText(
            'yyyy-mm-dd',
        );

        // closed details show which of them are filled in
        const more = getPanel(page).getByRole('button', {
            name: /^More Details/,
        });
        await more.tap();
        await expect(more.locator('[data-filled="true"]')).toHaveText([
            'Acquired Date',
        ]);

        // up to the top like the sheets of iOS; the edge of the screen, which
        // iOS uses to go back, does nothing
        const TOP = 10;
        const getTop = async () => (await getPanel(page).boundingBox())!.y;
        expect(await getTop()).toBe(TOP);
        await swipe(page, [5, height / 2], [width * 0.7, height / 2]);
        await page.waitForTimeout(300);
        expect(await getTop()).toBe(TOP);
        await expect(getConfirm(page)).toHaveCount(0);

        // the header drags it down at any time: asks, back in place
        await getPanel(page)
            .locator('.form-panel__body')
            .evaluate((body) => body.scrollTo(0, 200));
        await swipe(page, [width / 2, 300], [width / 2, 600]); // only scrolls
        await expect(getConfirm(page)).toHaveCount(0);
        await swipe(page, [width / 2, 30], [width / 2, 500]);
        await getConfirm(page)
            .getByRole('button', { name: 'Keep Editing' })
            .tap();
        await expect.poll(getTop).toBe(TOP);
        await expect(getInput(page, 'category')).toHaveValue('Clothing');
        await waitForOnlyPanel(page);
        await swipe(page, [width / 2, 30], [width / 2, 500]);
        await getConfirm(page).getByRole('button', { name: 'Discard' }).tap();
        await expect(getPanel(page)).toHaveCount(0);
        expect(page.url()).toBe(tripUrl);

        // the page behind doesn't scroll, neither from the header nor the form
        await page.goto('/gears');
        await page.addStyleTag({
            content: '#__nuxt { min-height: 3000px }',
        });
        // one further down the page: the one in the header is at the very top,
        // and tapping it would scroll back there
        const createButton = page
            .getByRole('button', { name: 'Create Gear' })
            .filter({ visible: true })
            .last();
        await expect(createButton).toBeVisible();
        const getScroll = () => page.evaluate(() => window.scrollY);
        await expect
            .poll(async () => {
                await page.evaluate(() => window.scrollTo(0, 300));
                await page.waitForTimeout(300);
                return getScroll();
            })
            .toBe(300);
        await createButton.tap();
        await expect(getInput(page, 'name')).toBeFocused();
        const scrollBefore = await getScroll(); // tapping may scroll to it
        expect(scrollBefore).toBeGreaterThan(0);
        await swipe(page, [width / 2, 500], [width / 2, 100]);
        await swipe(page, [width / 2, height - 20], [width / 2, 300]);
        expect(await getScroll()).toBe(scrollBefore);

        // nothing typed: a short drag is undone, a long one closes it, also
        // from the fields when they are at the top
        // the fling of the swipe above may still be going on
        await expect
            .poll(async () => {
                const body = getPanel(page).locator('.form-panel__body');
                await body.evaluate((element) => element.scrollTo(0, 0));
                await page.waitForTimeout(300);
                return body.evaluate((element) => element.scrollTop);
            })
            .toBe(0);
        await swipe(page, [width / 2, 30], [width / 2, 60]);
        await expect.poll(getTop).toBe(TOP);
        await swipe(page, [width / 2, 250], [width / 2, 650]);
        await expect(getPanel(page)).toHaveCount(0);
        await expect(page).toHaveURL(/\/gears$/);
        await expect.poll(getScroll).toBe(scrollBefore);
        await context.close();
    });

    test('desktop: view and edit the fields of a gear', async ({ page }) => {
        const pageErrors: string[] = [];
        page.on('pageerror', ({ message }) => pageErrors.push(message));
        await signInWithEmulator(page);
        await createGear(page, 'Old Tent', 'Shelter');
        await createGear(page, 'Quilt', 'Sleep');

        // a link to a gear that doesn't exist
        await page.goto('/gears?gear=missing');
        await expect(page).toHaveURL(/\/gears$/);
        await expect(getPanel(page)).toHaveCount(0);

        // every field is listed, and one browser back closes the panel
        await getCard(page, 'Old Tent').click();
        await expect(getValue(page, 'name')).toHaveText('Old Tent');
        await expect(getValue(page, 'weight')).toHaveText('Not filled in');
        await expect(getPanel(page).locator('[data-value]')).toHaveCount(10);
        await expect(getPanel(page)).toContainText('Not used in any trips');
        const tentUrl = page.url();
        expect(tentUrl).toMatch(/\/gears\?gear=[^&]+$/);
        await getCard(page, 'Quilt').click();
        await expect(getValue(page, 'name')).toHaveText('Quilt');
        expect(page.url()).not.toBe(tentUrl);
        await page.goBack();
        await expect(getPanel(page)).toHaveCount(0);
        await expect(page).toHaveURL(/\/gears$/);

        // a clicked field is edited in the same place: texts don't move
        await getCard(page, 'Old Tent').click();
        const getLeft = (locator: Locator) =>
            locator.evaluate((element) => {
                const { x, y, height } = element.getBoundingClientRect();
                const { paddingLeft, borderLeftWidth } =
                    getComputedStyle(element);
                return [
                    x + parseFloat(paddingLeft) + parseFloat(borderLeftWidth),
                    y + height / 2,
                ].map(Math.round);
            });
        await page.waitForTimeout(500); // slides in
        const before = await getLeft(getValue(page, 'name'));
        await editField(page, 'name');
        await expect(getInput(page, 'name')).toBeFocused();
        expect(await getLeft(getInput(page, 'name'))).toEqual(before);
        expect(page.url()).toBe(tentUrl);
        await expect(getPanel(page)).toContainText('will sync to all trips');
        await expect(
            getPanel(page).getByRole('button', {
                name: /^(Edit|Save|Cancel)$/,
            }),
        ).toHaveCount(0);

        // unchanged: closes without saving. Escape keeps the panel open.
        await page.keyboard.press('Escape');
        await expect(getValue(page, 'name')).toHaveText('Old Tent');
        await expect(getPanel(page)).toHaveCount(1);
        await expect(getChip(page)).toHaveCount(0);

        // Escape saves too, and it can be undone
        await editField(page, 'name');
        await getInput(page, 'name').fill('Wrong Tent');
        await page.keyboard.press('Escape');
        await expect(getValue(page, 'name')).toHaveText('Wrong Tent');
        await expect(getCard(page, 'Wrong Tent')).toHaveCount(1);
        await expect(getChip(page)).toContainText('Saved');
        // centered in the panel
        const getCenter = async (locator: Locator) => {
            const { x, width } = (await locator.boundingBox())!;
            return Math.round(x + width / 2);
        };
        await expect
            .poll(async () =>
                Math.abs(
                    (await getCenter(getChip(page))) -
                        (await getCenter(getPanel(page))),
                ),
            )
            .toBeLessThanOrEqual(1); // the border of the panel
        await clickUndo(page);
        await expect(getValue(page, 'name')).toHaveText('Old Tent');
        await expect(getCard(page, 'Old Tent')).toHaveCount(1);
        await expect(getChip(page)).toHaveText('Change undone');

        // Tab saves and goes on to the next field
        await editField(page, 'name');
        await page.keyboard.press('Tab');
        // a list opens by itself, and Tab still goes on
        await expect(
            page.getByRole('option', { selected: true }).locator('svg').last(),
        ).toBeVisible(); // the check
        await page.keyboard.press('Tab');
        await expect(page.getByRole('option')).toHaveCount(0);
        await expect(getInput(page, 'weight')).toBeFocused();
        await page.keyboard.type('1450');
        await page.keyboard.press('Tab');
        await expect(getValue(page, 'weight')).toHaveText('1.45 kg');
        await page.keyboard.press('Escape');

        // a select opens right away, and picking saves
        await editField(page, 'category');
        await page.getByRole('option', { name: 'Sleeping' }).click();
        await expect(getValue(page, 'category')).toContainText('Sleeping');
        await expect(getField(page, 'category')).toHaveCount(0);
        await clickUndo(page);
        await expect(getValue(page, 'category')).toContainText('Shelter');
        // the brand and the calendar
        await editField(page, 'brand');
        await getInput(page, 'brand').fill('nemo');
        await getPanel(page).getByRole('option').first().click();
        await expect(getValue(page, 'brand')).toHaveText(/nemo/i);
        await editField(page, 'acquiredDate');
        await page.locator('[data-today]').first().click();
        await expect(getValue(page, 'acquiredDate')).toHaveText(
            /^\d{4}\/\d{2}\/\d{2}/,
        );

        // Tab goes through all fields, to the last one
        await editField(page, 'name');
        for (let i = 0; i < 9; i++) {
            await page.keyboard.press('Tab');
            await page.waitForTimeout(50);
        }
        await expect(getInput(page, 'privateNote')).toBeFocused();
        for (let i = 0; i < 3; i++) await page.keyboard.press('Shift+Tab');
        // the calendar too, on the chosen day
        await page.locator('[data-reka-calendar-cell-trigger]:focus').waitFor();
        const dateBefore = await getInput(page, 'acquiredDate').inputValue();
        await page.keyboard.press('ArrowLeft');
        await page.keyboard.press('Enter');
        await expect(getValue(page, 'acquiredDate')).not.toContainText(
            dateBefore.replaceAll('-', '/'),
        );
        await page.keyboard.press('Tab');
        await expect(getInput(page, 'purchasedFrom')).toBeFocused();
        await page.keyboard.press('Escape');

        // suggestions of another gear, chosen with the arrow keys
        await editField(page, 'purchasedFrom');
        await getInput(page, 'purchasedFrom').fill('Samplus');
        await page.keyboard.press('Enter');
        await getCard(page, 'Quilt').click();
        await editField(page, 'purchasedFrom');
        await page.getByRole('option', { name: 'Samplus' }).waitFor();
        await page.keyboard.press('ArrowDown');
        await page.keyboard.press('Enter');
        await expect(getValue(page, 'purchasedFrom')).toHaveText('Samplus');
        await editField(page, 'purchasedFrom');
        await expect(
            getPanel(page)
                .getByRole('option', { name: 'Samplus', selected: true })
                .locator('svg'),
        ).toBeVisible();
        await page.keyboard.press('Escape');
        await getCard(page, 'Old Tent').click();

        // the chip goes away with the gear it belongs to
        for (const leave of [
            () => getCard(page, 'Quilt').click(),
            () => clickButton(page, 'Collapse'),
        ]) {
            await editField(page, 'description');
            await getInput(page, 'description').fill(`Note ${Date.now()}`);
            await page.keyboard.press('Escape');
            await expect(getChip(page)).toContainText('Saved');
            await leave();
            await expect(getChip(page)).toHaveCount(0, { timeout: 1500 });
        }
        await getCard(page, 'Old Tent').click();

        // invalid: stays open, and leaving asks first
        await editField(page, 'productUrl');
        await getInput(page, 'productUrl').fill('nope');
        // also when the list of another field takes the focus
        await getValue(page, 'category').click();
        await page.keyboard.press('Escape');
        await expect(getField(page, 'productUrl')).toContainText(
            'valid web address',
        );
        await getCard(page, 'Quilt').click();
        await getConfirm(page)
            .getByRole('button', { name: 'Keep Editing' })
            .click();
        await expect(getInput(page, 'productUrl')).toHaveValue('nope');
        await getInput(page, 'productUrl').fill('www.example.com/tents/1');
        await page.keyboard.press('Enter');
        const link = getValue(page, 'productUrl').getByRole('link');
        await expect(link).toHaveText('example.com/...');
        await expect(link).toHaveAttribute(
            'href',
            'https://www.example.com/tents/1',
        );
        await expect(link).toHaveAttribute('target', '_blank');

        // a failure keeps what was typed
        const gearId = new URL(page.url()).searchParams.get('gear')!;
        await refuseChanges(gearId);
        await editField(page, 'privateNote');
        await getInput(page, 'privateNote').fill('Patched floor');
        await page.keyboard.press('Escape');
        await expect(getField(page, 'privateNote')).toContainText(
            "Couldn't save",
        );
        await expect(getInput(page, 'privateNote')).toHaveValue(
            'Patched floor',
        );
        // leaving the field saves once more from a timer: not allowed before that
        await page.evaluate(() => new Promise((done) => setTimeout(done)));
        await refuseChanges();
        await getInput(page, 'privateNote').press('Escape');
        await expect(getValue(page, 'privateNote')).toHaveText('Patched floor');

        // switching right after typing saves without asking
        await editField(page, 'price');
        await getInput(page, 'price').fill('1200');
        await getCard(page, 'Quilt').click();
        await expect(getValue(page, 'name')).toHaveText('Quilt');
        await expect(getConfirm(page)).toHaveCount(0);
        await getCard(page, 'Old Tent').click();
        await expect(getValue(page, 'price')).toHaveText(/^[A-Z]{3}\s1,200$/);
        await page.waitForTimeout(500);
        await page.reload();
        await expect(getValue(page, 'price')).toHaveText(/^[A-Z]{3}\s1,200$/);
        await expect(getValue(page, 'privateNote')).toHaveText('Patched floor');
        // clearing removes the value
        await editField(page, 'price');
        await getInput(page, 'price').fill('');
        await page.keyboard.press('Enter');
        await expect(getValue(page, 'price')).toHaveText('Not filled in');

        // the photo: buttons on hover, and removing asks first
        const photo = getPanel(page).locator('.gear-detail-photo');
        await photo
            .locator('input[type="file"]')
            .setInputFiles('public/favicon-96x96.png');
        const removePhoto = photo.getByRole('button', { name: 'Remove Photo' });
        await photo.hover();
        await expect(getCard(page, 'Old Tent').locator('img')).toHaveCount(1);
        await removePhoto.click();
        await page
            .getByRole('dialog', { name: 'Remove Photo' })
            .getByRole('button', { name: 'Remove Photo' })
            .click();
        await expect(
            photo.getByRole('button', { name: 'Choose Photo' }),
        ).toBeVisible();
        await expect(getCard(page, 'Old Tent').locator('img')).toHaveCount(0);

        // the menu of the list starts with the name
        await openMenu(getCard(page, 'Quilt'));
        await clickMenuItem(page, 'Edit');
        await expect(getInput(page, 'name')).toHaveValue('Quilt');
        await expect(getInput(page, 'name')).toBeFocused();
        await expect(page.getByRole('menu')).toHaveCount(0); // fades out
        await page.keyboard.press('Escape');
        await page.keyboard.press('Escape');
        await expect(getPanel(page)).toHaveCount(0);

        expect(pageErrors).toEqual([]);

        // from viewing to creating, and back to the list
        await getCard(page, 'Quilt').click();
        await expect(getValue(page, 'name')).toHaveText('Quilt');
        await page.evaluate(() =>
            document
                .querySelector<HTMLElement>(
                    '#category-section-packs button[aria-label="Create Gear"]',
                )!
                .click(),
        );
        await expect(getInput(page, 'name')).toHaveValue('');
        await expect(getPanel(page)).toHaveCount(1);
        // the drawer is gone: only the dialog is left
        await expect(page).toHaveURL(/\/gears$/);
        await expect(getField(page, 'category')).toContainText('Pack');
        await clickButton(page, 'Cancel');
        await expect(getPanel(page)).toHaveCount(0);
        await expect(page).toHaveURL(/\/gears$/);
    });

    test('desktop: the panel next to the list, and the arrow keys', async ({
        page,
    }) => {
        await signInWithEmulator(page);
        for (const name of ['Tent', 'Tarp', 'Pegs']) {
            await createGear(page, name, 'Shelter');
        }
        const getActive = () =>
            page.locator('[data-gear-id][aria-pressed="true"]');
        const cards = page.locator('[data-gear-id]');

        // below the app header, and the list makes room for it
        await cards.nth(0).click();
        await expect(getActive()).toHaveCount(1);
        await expect
            .poll(async () => (await getPanel(page).boundingBox())!.x)
            .toBe(800);
        const header = (await page.locator('.app-header').boundingBox())!;
        expect((await getPanel(page).boundingBox())!.y).toBe(
            header.y + header.height,
        );
        await expect
            .poll(async () => {
                const boxes = await Promise.all(
                    [0, 1].map((index) => cards.nth(index).boundingBox()),
                );
                return (
                    boxes[0]!.y === boxes[1]!.y &&
                    boxes[1]!.x + boxes[1]!.width <= 800
                );
            })
            .toBe(true);

        // the arrow keys move through the list, and stop at its ends
        const expectActive = async (index: number) => {
            await expect(cards.nth(index)).toHaveAttribute(
                'aria-pressed',
                'true',
            );
            await expect(getActive()).toHaveCount(1);
        };
        await page.keyboard.press('ArrowUp');
        await expectActive(0);
        await page.keyboard.press('ArrowDown');
        await expectActive(1);
        await page.keyboard.press('ArrowDown');
        await expectActive(2);
        await page.keyboard.press('ArrowUp');
        await expectActive(1);

        // a low window: the open gear is never below the sticky headers
        await page.setViewportSize({ width: 1280, height: 480 });
        for (const key of ['ArrowDown', 'ArrowUp', 'ArrowUp', 'ArrowDown']) {
            await page.keyboard.press(key);
            await expect
                .poll(async () => {
                    const { y, height } = (await getActive().boundingBox())!;
                    return y >= 180 && y + height <= 480;
                })
                .toBe(true);
        }
        // also when pressing the keys quickly
        for (const key of ['ArrowDown', 'ArrowUp', 'ArrowDown', 'ArrowUp']) {
            await page.keyboard.press(key);
        }
        await page.waitForTimeout(600);
        await expectActive(1);
        expect((await getActive().boundingBox())!.y).toBeGreaterThan(180);
        await page.setViewportSize({ width: 1280, height: 720 });
        await expectActive(1);

        // in a field they move the cursor, not the list
        await editField(page, 'privateNote');
        await page.keyboard.type('300');
        await editField(page, 'name');
        await page.keyboard.press('ArrowLeft');
        await expectActive(1);
        await page.keyboard.press('Enter');
        await expect(getValue(page, 'privateNote')).toHaveText('300');
        // after that they do again
        await page.keyboard.press('ArrowDown');
        await expectActive(2);
        await expect(getValue(page, 'privateNote')).toHaveText('Not filled in');

        // clicking the open gear closes it; the next one is viewed again
        await getActive().click();
        await expect(getPanel(page)).toHaveCount(0);
        await expect(page).toHaveURL(/\/gears$/);
        await cards.nth(0).click();
        await expect(getValue(page, 'name')).toBeVisible();
    });

    test('desktop: archive, unarchive and delete a viewed gear', async ({
        page,
    }) => {
        await signInWithEmulator(page);
        await createGear(page, 'Old Tent');
        await createGear(page, 'Quilt');

        await getCard(page, 'Old Tent').click();
        await openMenu(getPanel(page));
        await clickMenuItem(page, 'Archive');
        const dialog = page.getByRole('dialog', { name: 'Archive Gear' });
        await dialog.getByRole('button', { name: 'Cancel' }).click();
        await expect(dialog).toHaveCount(0);
        await expect(getValue(page, 'name')).toHaveText('Old Tent');
        await openMenu(getPanel(page));
        await clickMenuItem(page, 'Archive');
        await dialog.getByRole('combobox').click();
        await page.getByRole('option', { name: 'Sold' }).click();
        await dialog.getByRole('button', { name: 'Archive' }).click();
        await expect(getPanel(page)).toHaveCount(0);
        await expect(getCard(page, 'Old Tent')).toHaveCount(0);

        // archived gears can be viewed and edited too
        await page.goto('/archived-gears');
        await getCard(page, 'Old Tent').click();
        await expect(page).toHaveURL(/\/archived-gears\?gear=/);
        await expect(getValue(page, 'archiveReason')).toHaveText('Sold');
        await editField(page, 'archiveReason');
        await page.getByRole('option', { name: 'Given Away' }).click();
        await editField(page, 'archiveNote');
        await getInput(page, 'archiveNote').fill('To a friend');
        await page.keyboard.press('Enter');
        await editField(page, 'name');
        await getInput(page, 'name').fill('Older Tent');
        await page.keyboard.press('Enter');
        await expect(getValue(page, 'archiveReason')).toHaveText('Given Away');
        await expect(getValue(page, 'archiveNote')).toHaveText('To a friend');
        await expect(getValue(page, 'name')).toHaveText('Older Tent');
        await openMenu(getPanel(page));
        await clickMenuItem(page, 'Unarchive');
        await expect(getPanel(page)).toHaveCount(0);
        await expect(getCard(page, 'Older Tent')).toHaveCount(0);

        await page.goto('/gears');
        await getCard(page, 'Older Tent').click();
        await openMenu(getPanel(page));
        await clickMenuItem(page, 'Delete');
        await page
            .getByRole('dialog', { name: 'Delete Gear' })
            .getByRole('button', { name: 'Delete' })
            .click();
        await expect(getPanel(page)).toHaveCount(0);
        await expect(page).toHaveURL(/\/gears$/);
        await expect(getCard(page, 'Older Tent')).toHaveCount(0);
        await expect(getCard(page, 'Quilt')).toHaveCount(1);

        // taken back, for good
        await clickUndo(page);
        await expect(getCard(page, 'Older Tent')).toHaveCount(1);
        await page.reload();
        await expect(getCard(page, 'Older Tent')).toHaveCount(1);

        // closing the app right after deleting doesn't bring it back
        await openMenu(getCard(page, 'Older Tent'));
        await clickMenuItem(page, 'Delete');
        await page
            .getByRole('dialog', { name: 'Delete Gear' })
            .getByRole('button', { name: 'Delete' })
            .click();
        await expect(getCard(page, 'Older Tent')).toHaveCount(0);
        await page.reload();
        await expect(getCard(page, 'Quilt')).toHaveCount(1);
        await expect(getCard(page, 'Older Tent')).toHaveCount(0);
        await expect
            .poll(() =>
                page.evaluate(
                    () =>
                        Object.keys(localStorage).filter((key) =>
                            key.startsWith('everygram_gear_deletion:'),
                        ).length,
                ),
            )
            .toBe(0);
        await expect(getCard(page, 'Older Tent')).toHaveCount(0);
    });

    test('desktop: view and edit gears of a trip', async ({ page }) => {
        // wide enough for the panel not to cover the list
        await page.setViewportSize({ width: 2800, height: 1000 });
        await signInWithEmulator(page);
        const tripUrl = await createTrip(page);
        const getRow = (name: string) =>
            page.locator('#__nuxt').getByRole('row').filter({ hasText: name });

        await openCreateInTrip(page);
        await getInput(page, 'name').fill('Tarp');
        await clickButton(page, 'Save & Add Next');
        await expect(getPanel(page)).toContainText('1 saved: Tarp');
        await getPanel(page).getByRole('checkbox').click();
        await getInput(page, 'name').fill('Borrowed Stove');

        await page.keyboard.press('Escape');
        await getConfirm(page).getByRole('button', { name: 'Discard' }).click();
        await expect(getPanel(page)).toHaveCount(0);
        await getRow('Tarp').click();
        await expect(getValue(page, 'name')).toHaveText('Tarp');
        await expect(getPanel(page)).toHaveCount(1);
        await page.goBack();
        await expect(getPanel(page)).toHaveCount(0);

        // the trip it was used in: this one, so it leads nowhere
        await getRow('Tarp').click();
        await expect(getPanel(page)).toContainText('This trip');
        await expect(
            getPanel(page).getByRole('link', { name: 'Panel Trip' }),
        ).toHaveCount(0);

        // for one trip only: can still be added to the library
        await page.goto(tripUrl);
        await openCreateInTrip(page);
        await getInput(page, 'name').fill('Borrowed Stove');
        await getPanel(page).getByRole('checkbox').click();
        await clickButton(page, 'Save');
        await expect(getPanel(page)).toHaveCount(0);
        await getRow('Borrowed Stove').click();
        await expect(getPanel(page)).toContainText('Not in your Gears');
        // removing it from its only trip deletes it
        for (const element of [getRow('Borrowed Stove'), getPanel(page)]) {
            await openMenu(element);
            await expect(
                page.getByRole('menuitem', { name: 'Delete' }),
            ).toHaveCount(1);
            await expect(
                page.getByRole('menuitem', { name: 'Remove From Trip' }),
            ).toHaveCount(0);
            await page.keyboard.press('Escape');
            await expect(page.getByRole('menu')).toHaveCount(0);
        }
        // asks first, from the list and from the panel
        const addDialog = page.getByRole('dialog', { name: 'Add To Gears' });
        await openMenu(getRow('Borrowed Stove'));
        await clickMenuItem(page, 'Add To Gears');
        await addDialog.getByRole('button', { name: 'Cancel' }).click();
        await expect(addDialog).toHaveCount(0);
        await expect(getPanel(page)).toContainText('Not in your Gears');
        await clickButton(page, 'Add To Gears');
        await addDialog.getByRole('button', { name: 'Add To Gears' }).click();
        await expect(addDialog).toHaveCount(0);
        await expect(getPanel(page)).not.toContainText('Not in your Gears');
        await openMenu(getPanel(page));
        await expect(
            page.getByRole('menuitem', { name: 'Archive' }),
        ).toBeVisible();
        await page.keyboard.press('Escape');

        // the menu of the list edits, and the row shows the new name
        await openMenu(getRow('Tarp'));
        await clickMenuItem(page, 'Edit');
        // it takes the arrow keys below while it fades out
        await expect(page.getByRole('menu')).toHaveCount(0);
        await expect(getPanel(page)).toContainText('will sync to your Gears');
        await getInput(page, 'name').fill('Big Tarp');
        await page.keyboard.press('Enter');
        await expect(getValue(page, 'name')).toHaveText('Big Tarp');
        await expect(getRow('Big Tarp')).toHaveCount(1);

        // the arrow keys and the actions of the trip work with the panel open
        await expect(getValue(page, 'name')).toHaveText('Big Tarp');
        // the new name moves it to the top
        await expect
            .poll(() =>
                getRow('Big Tarp').evaluate(
                    (row) => (row as HTMLTableRowElement).rowIndex,
                ),
            )
            .toBe(0);
        await page.keyboard.press('ArrowDown');
        await expect(getValue(page, 'name')).toHaveText('Borrowed Stove');
        await expect(getRow('Borrowed Stove')).toHaveAttribute(
            'aria-current',
            'true',
        );
        // a click closes it, and opens it again
        await getRow('Borrowed Stove').click();
        await expect(getPanel(page)).toHaveCount(0);
        await expect(page).toHaveURL(tripUrl);
        await getRow('Borrowed Stove').click();
        await expect(getValue(page, 'name')).toHaveText('Borrowed Stove');
        await openMenu(getPanel(page));
        await expect(page.getByRole('menuitem')).toHaveText([
            'Remove From Trip',
            'Archive',
            'Delete',
        ]);
        await expect(page.getByRole('menu').getByRole('separator')).toHaveCount(
            0,
        );
        await page.keyboard.press('Escape');
        await expect(page.getByRole('menu')).toHaveCount(0);

        // the quantity is a field, saved in the trip
        await expect(getValue(page, 'quantity')).toHaveText('1');
        await editField(page, 'quantity');
        await getInput(page, 'quantity').fill('3');
        await getInput(page, 'quantity').press('Enter');
        await expect(getValue(page, 'quantity')).toHaveText('3');
        await expect(getRow('Borrowed Stove')).toContainText('× 3');
        await editField(page, 'quantity');
        const increase = getField(page, 'quantity').getByRole('button').first();
        await increase.click();
        await expect(getInput(page, 'quantity')).toHaveValue('4');
        await expect(getInput(page, 'quantity')).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(getValue(page, 'quantity')).toHaveText('4');
        await expect(getRow('Borrowed Stove')).toContainText('× 4');
        await clickUndo(page);
        await expect(getRow('Borrowed Stove')).toContainText('× 3');
        await expect(getValue(page, 'quantity')).toHaveText('3');
        await page.setViewportSize(MOBILE);
        await clickButton(page, 'Edit');
        await getInput(page, 'quantity').fill('5');
        await clickButton(page, 'Save');
        await expect(getValue(page, 'quantity')).toHaveText('5');
        await page.setViewportSize({ width: 2800, height: 1000 });
        await expect(getRow('Borrowed Stove')).toContainText('× 5');
        await openMenu(getPanel(page));
        await clickMenuItem(page, 'Remove From Trip');
        await expect(getPanel(page)).toHaveCount(0);
        await expect(getRow('Borrowed Stove')).toHaveCount(0);

        // from the library to the trip, in a new tab
        await page.goto('/gears');
        await getCard(page, 'Big Tarp').click();
        await expect(getValue(page, 'name')).toHaveText('Big Tarp');
        await expect(getValue(page, 'quantity')).toHaveCount(0);
        const [tripTab] = await Promise.all([
            page.waitForEvent('popup'),
            getPanel(page).getByRole('link', { name: 'Panel Trip' }).click(),
        ]);
        await expect(tripTab).toHaveURL(tripUrl);
        await tripTab.close();
        await expect(getValue(page, 'name')).toHaveText('Big Tarp');
    });

    test('iPhone: view, photo, edit and swipe back', async ({ browser }) => {
        const { userAgent, viewport } = devices['iPhone 13']!;
        const context = await browser.newContext({
            userAgent,
            viewport,
            hasTouch: true,
        });
        const page = await context.newPage();
        await signInWithEmulator(page);
        await createGear(page, 'Rain Jacket');
        const { width, height } = viewport;
        const getLeft = async () => (await getPanel(page).boundingBox())!.x;
        const swipeBack = () =>
            swipe(page, [5, height / 2], [width * 0.7, height / 2]);

        // slides in from the right, and a swipe moves it back there
        await getCard(page, 'Rain Jacket').tap();
        await expect(getPanel(page)).toHaveClass(/form-panel--page/);
        await expect.poll(getLeft).toBe(0);
        await swipe(page, [5, height / 2], [30, height / 2]);
        await expect.poll(getLeft).toBe(0);
        await swipeBack();
        await expect(getPanel(page)).toHaveCount(0);
        await expect(page).toHaveURL(/\/gears$/);

        // without a photo, one can be chosen without editing. It is saved
        // right away; a failure shows the placeholder again.
        await getCard(page, 'Rain Jacket').tap();
        const chooseFile = () =>
            getPanel(page)
                .locator('input[type="file"]')
                .setInputFiles('public/favicon-96x96.png');
        const placeholder = getPanel(page).getByRole('button', {
            name: 'Choose Photo',
        });
        await expect(placeholder).toBeVisible();
        await page.route(/:9199\//, (route) =>
            route.fulfill({ status: 403, body: '{}' }),
        );
        await chooseFile();
        await expect(getPanel(page).getByRole('alert')).toBeVisible();
        await expect(placeholder).toBeVisible();
        await page.unroute(/:9199\//);
        await chooseFile();
        await expect(getPanel(page).getByRole('alert')).toHaveCount(0);
        await expect(getCard(page, 'Rain Jacket').locator('img')).toHaveCount(
            1,
        );
        await expect(placeholder).toHaveCount(0);
        await expect(
            getPanel(page).getByRole('button', { name: 'Change Photo' }),
        ).toHaveCount(0);

        // editing: no keyboard yet, Enter moves on, unchanged goes to the list
        await getPanel(page).getByRole('button', { name: 'Edit' }).tap();
        await expect(getInput(page, 'name')).toHaveValue('Rain Jacket');
        expect(await getFocusedField(page)).toBeUndefined();
        await swipeBack();
        await expect(getPanel(page)).toHaveCount(0);

        // from the menu of the list, straight into editing
        await openMenu(getCard(page, 'Rain Jacket'));
        await page
            .locator('[role="dialog"]')
            .getByText('Edit', { exact: true })
            .tap();
        await getInput(page, 'name').fill('Wind Jacket');
        await page.keyboard.press('Enter');
        await expect(getInput(page, 'category')).toBeFocused();
        await waitForOnlyPanel(page);
        // touches don't reach the panel while it is still sliding in
        await expect(page.locator('html')).not.toHaveClass(/eg-vt-/);
        await swipeBack();
        await getConfirm(page)
            .getByRole('button', { name: 'Keep Editing' })
            .tap();
        await expect.poll(getLeft).toBe(0);

        // replacing the photo and saving right away: waits until it is ready
        const getPhoto = () =>
            getPanel(page)
                .locator('.gear-detail-photo img')
                .getAttribute('src');
        const oldPhoto = await getPhoto();
        await chooseFile();
        await getPanel(page).getByRole('button', { name: 'Save' }).tap();
        await expect(getValue(page, 'name')).toHaveText('Wind Jacket');
        // on top of the full screen page
        expect(
            await getChip(page).evaluate((chip) => {
                (chip as HTMLElement).style.pointerEvents = 'auto';
                const { x, y, width, height } = chip.getBoundingClientRect();
                return chip.contains(
                    document.elementFromPoint(x + width / 2, y + height / 2),
                );
            }),
        ).toBe(true);
        const newPhoto = await getPhoto();
        expect(newPhoto).toMatch(/^http/);
        expect(newPhoto).not.toBe(oldPhoto);
        await getPanel(page).getByRole('button', { name: 'Edit' }).tap();

        // removing the photo, and cancelling it
        const removePhoto = getPanel(page).getByRole('button', {
            name: 'Remove Photo',
        });
        await removePhoto.tap();
        await expect(placeholder).toBeVisible();
        await getPanel(page).getByRole('button', { name: 'Cancel' }).tap();
        await getConfirm(page).getByRole('button', { name: 'Discard' }).tap();
        await expect(getValue(page, 'name')).toHaveText('Wind Jacket');
        await expect(placeholder).toHaveCount(0);
        await getPanel(page).getByRole('button', { name: 'Edit' }).tap();
        await removePhoto.tap();
        await getPanel(page).getByRole('button', { name: 'Save' }).tap();
        await expect(getValue(page, 'name')).toHaveText('Wind Jacket');
        await expect(placeholder).toBeVisible();
        await expect(getCard(page, 'Wind Jacket').locator('img')).toHaveCount(
            0,
        );

        // the menu opens above the full screen page
        await openMenu(getPanel(page));
        await page
            .locator('[role="dialog"]')
            .getByText('Delete', { exact: true })
            .tap();
        await page
            .getByRole('dialog', { name: 'Delete Gear' })
            .getByRole('button', { name: 'Delete' })
            .tap();
        await expect(getPanel(page)).toHaveCount(0);
        await expect(getCard(page, 'Wind Jacket')).toHaveCount(0);
        await context.close();
    });
});
