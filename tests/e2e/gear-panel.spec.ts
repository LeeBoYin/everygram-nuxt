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
            'weight',
            'category',
            'brand',
            'description',
            'price',
            'acquiredDate',
            'purchasedFrom',
            'productUrl',
            'privateNote',
        ]);

        // reached with the buttons: choosing goes on to the next field
        await getInput(page, 'weight').focus();
        await pressIOSNext(page);
        await page.getByRole('option', { name: 'Shelter' }).tap();
        await expect(getInput(page, 'category')).toHaveValue('Shelter');
        await expect(getInput(page, 'brand')).toBeFocused();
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

        // swiping from the edge asks, and the panel is back in place
        const getTop = async () => (await getPanel(page).boundingBox())!.y;
        await swipe(page, [5, height / 2], [width * 0.7, height / 2]);
        await getConfirm(page)
            .getByRole('button', { name: 'Keep Editing' })
            .tap();
        await expect.poll(getTop).toBe(0);
        await expect(getInput(page, 'category')).toHaveValue('Clothing');
        await swipe(page, [5, height / 2], [width * 0.7, height / 2]);
        await getConfirm(page).getByRole('button', { name: 'Discard' }).tap();
        await expect(getPanel(page)).toHaveCount(0);
        expect(page.url()).toBe(tripUrl);

        // the page behind doesn't scroll, neither from the header nor the form
        await page.goto('/gears');
        await page.addStyleTag({
            content: '#__nuxt { min-height: 3000px }',
        });
        const createButton = page
            .getByRole('button', { name: 'Create Gear' })
            .first();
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
        await swipe(page, [width / 2, 30], [width / 2, 500]);
        await swipe(page, [width / 2, 500], [width / 2, 100]);
        await swipe(page, [width / 2, height - 20], [width / 2, 300]);
        expect(await getScroll()).toBe(scrollBefore);

        // nothing typed: a short swipe is undone, a long one slides it down
        await swipe(page, [5, height / 2], [30, height / 2]);
        await expect.poll(getTop).toBe(0);
        await swipe(page, [5, height / 2], [width * 0.7, height / 2]);
        await expect(getPanel(page)).toHaveCount(0);
        await expect(page).toHaveURL(/\/gears$/);
        await expect.poll(getScroll).toBe(scrollBefore);
        await context.close();
    });
});
