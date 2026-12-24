import { test, expect, devices, type Page } from '@playwright/test';
import {
    AUTH_EMULATOR_URL,
    isEmulatorRunning,
    signInWithEmulator,
} from './emulator';

type TestWindow = Window & {
    CloseWatcher: new () => EventTarget;
    isBackPress: boolean;
    watcherCount: number;
    closeCount: number;
};

/**
 * Playwright can't press the back button of Android, and `page.goBack()` skips
 * `CloseWatcher`. Desktop Chrome sends the same close request for the Escape
 * key, so that is pressed while hiding the key itself from the page.
 */
const setUpBackButton = (page: Page) =>
    page.addInitScript(() => {
        const testWindow = window as unknown as TestWindow;
        testWindow.watcherCount = 0;
        testWindow.closeCount = 0;
        testWindow.CloseWatcher = class extends testWindow.CloseWatcher {
            constructor() {
                super();
                testWindow.watcherCount++;
                this.addEventListener('close', () => testWindow.closeCount++);
            }
        };
        for (const type of ['keydown', 'keyup']) {
            window.addEventListener(
                type,
                (event) => {
                    if (testWindow.isBackPress && event.isTrusted) {
                        event.stopImmediatePropagation();
                    }
                },
                { capture: true },
            );
        }
    });

const getCloseCount = (page: Page) =>
    page.evaluate(() => (window as unknown as TestWindow).closeCount);

const pressBack = async (page: Page) => {
    const setBackPress = (value: boolean) =>
        page.evaluate((isBackPress) => {
            Object.assign(window, { isBackPress });
        }, value);
    const countBefore = await getCloseCount(page);
    await setBackPress(true);
    await page.keyboard.press('Escape');
    await setBackPress(false);
    // nothing to close: the browser goes back
    if ((await getCloseCount(page)) === countBefore) await page.goBack();
};

const { userAgent, viewport, isMobile, hasTouch, deviceScaleFactor } =
    devices['Pixel 7']!;
const ANDROID = {
    userAgent,
    viewport,
    isMobile,
    hasTouch,
    deviceScaleFactor,
};

const getLayers = (page: Page) =>
    page.locator('[data-dismissable-layer][data-state="open"]');

const openDesignSystem = async (page: Page) => {
    await page.goto('/');
    await page.goto('/design-system', { waitUntil: 'networkidle' });
};
const getButton = (page: Page, name: string) =>
    page.getByRole('button', { name, exact: true });

const getPanel = (page: Page) => page.locator('.form-panel[data-state="open"]');
const getField = (page: Page, name: string) =>
    getPanel(page)
        .locator(`[data-field="${name}"] input:not(.field-stop)`)
        .first();
const getPrompt = (page: Page) =>
    page.getByRole('dialog').filter({ hasText: 'Discard unsaved changes?' });

test.describe('Android back button', () => {
    test.use(ANDROID);
    test.beforeEach(({ page }) => setUpBackButton(page));

    test('closes each kind of layer, then leaves the page', async ({
        page,
    }) => {
        await openDesignSystem(page);
        for (const name of [
            '開啟 Dialog (UModal)',
            'Dropdown 預設靠左',
            '開啟 Drawer (UDrawer)',
            '開啟 Popover',
        ]) {
            await getButton(page, name).tap();
            await expect(getLayers(page)).toHaveCount(1);
            await pressBack(page);
            await expect(getLayers(page)).toHaveCount(0);
            await expect(page).toHaveURL(/\/design-system$/);
        }

        const select = page.locator('button[role="combobox"]').first();
        await select.tap();
        await expect(page.getByRole('listbox')).toBeVisible();
        await pressBack(page);
        await expect(page.getByRole('listbox')).toHaveCount(0);
        await expect(page).toHaveURL(/\/design-system$/);

        // closed in another way: doesn't use up a press
        await getButton(page, '開啟 Dialog (UModal)').tap();
        await getLayers(page).getByRole('button', { name: '取消' }).tap();
        await expect(getLayers(page)).toHaveCount(0);
        await pressBack(page);
        await expect(page).toHaveURL(/\/$/);
    });

    test('closes one layer at a time, also with a real Escape key', async ({
        page,
    }) => {
        await openDesignSystem(page);
        const openTwo = async () => {
            await getButton(page, '開啟 Slideover (USlideover)').tap();
            await expect(getLayers(page)).toHaveCount(1);
            // covered by the first one
            await getButton(page, '開啟 Drawer (UDrawer)').dispatchEvent(
                'click',
            );
            await expect(getLayers(page)).toHaveCount(2);
        };
        for (const press of [
            () => pressBack(page),
            () => page.keyboard.press('Escape'),
        ]) {
            await openTwo();
            await press();
            await expect(getLayers(page)).toHaveCount(1);
            await page.waitForTimeout(600); // nothing closes later on
            await expect(getLayers(page)).toHaveCount(1);
            await expect(getLayers(page)).toContainText('裝備詳情側邊欄');
            await press();
            await expect(getLayers(page)).toHaveCount(0);
        }
        await expect(page).toHaveURL(/\/design-system$/);
    });
});

test('desktop keeps the Escape key to itself', async ({ page }) => {
    await setUpBackButton(page);
    await openDesignSystem(page);
    await getButton(page, '開啟 Dialog (UModal)').click();
    await expect(getLayers(page)).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(getLayers(page)).toHaveCount(0);
    expect(
        await page.evaluate(
            () => (window as unknown as TestWindow).watcherCount,
        ),
    ).toBe(0);
});

test.describe('Android back button (Firebase Emulators)', () => {
    test.use(ANDROID);
    test.beforeAll(async () => {
        if (await isEmulatorRunning()) return;
        if (process.env.REQUIRE_EMULATOR === 'true') {
            throw new Error(
                `Firebase Auth emulator not reachable at ${AUTH_EMULATOR_URL}. Run via \`npm run test:e2e\`.`,
            );
        }
        test.skip(true, 'Firebase Emulators not running.');
    });
    test.beforeEach(({ page }) => setUpBackButton(page));

    test('import, trip dialog, and creating a gear with its lists and prompt', async ({
        page,
    }) => {
        await signInWithEmulator(page);

        // a menu, and the dialog opened from it
        await page.goto('/gears');
        await page
            .getByRole('button', { name: /Import Gears/i })
            .first()
            .tap();
        await expect(getLayers(page)).toHaveCount(1);
        await pressBack(page);
        await expect(getLayers(page)).toHaveCount(0);
        await page
            .getByRole('button', { name: /Import Gears/i })
            .first()
            .tap();
        await getLayers(page).getByText(/CSV/i).first().tap();
        const importDialog = page.getByRole('dialog', { name: 'Import Gears' });
        await expect(importDialog).toBeVisible();
        await pressBack(page);
        await expect(importDialog).toHaveCount(0);
        await expect(page).toHaveURL(/\/gears$/);

        await page.goto('/trips');
        await page
            .getByRole('button', { name: /Create Trip/i })
            .first()
            .tap();
        await expect(getLayers(page)).toHaveCount(1);
        await pressBack(page);
        await expect(getLayers(page)).toHaveCount(0);
        await expect(page).toHaveURL(/\/trips$/);

        // the options of a field close before the panel does
        await page.goto('/gears');
        const panel = getPanel(page);
        const getInput = (name: string) => getField(page, name);
        const prompt = getPrompt(page);
        const openPanel = async () => {
            await page
                .getByRole('button', { name: /Create Gear/i })
                .first()
                .tap();
            await expect(getInput('name')).toBeFocused();
        };
        await openPanel();
        for (const name of ['category', 'brand']) {
            await getInput(name).tap();
            await expect(panel.getByRole('listbox')).toBeVisible();
            await pressBack(page);
            await expect(panel.getByRole('listbox')).toHaveCount(0);
            await expect(panel).toBeVisible();
        }

        // nothing typed: closes right away
        await pressBack(page);
        await expect(panel).toHaveCount(0);
        await expect(page).toHaveURL(/\/gears$/);

        // unsaved content: asks first, and back means keep editing
        await openPanel();
        await getInput('name').fill('Not saved');
        await pressBack(page);
        await expect(prompt).toBeVisible();
        await pressBack(page);
        await expect(prompt).toHaveCount(0);
        await expect(getInput('name')).toHaveValue('Not saved');
        await expect(page).toHaveURL(/\/gears$/);
        await pressBack(page);
        await prompt.getByRole('button', { name: 'Discard' }).tap();
        await expect(panel).toHaveCount(0);
        await expect(page).toHaveURL(/\/gears$/);
    });

    test('a gear with its own URL: only what is on top of it closes', async ({
        page,
    }) => {
        await signInWithEmulator(page);
        await page.goto('/gears');
        const panel = getPanel(page);
        await page
            .getByRole('button', { name: /Create Gear/i })
            .first()
            .tap();
        await getField(page, 'name').fill('Tarp');
        await panel.getByRole('button', { name: 'Save', exact: true }).tap();
        await page.getByRole('button', { name: 'Save & Close' }).tap();
        await expect(panel).toHaveCount(0);

        await page.locator('.gear-card-horizontal', { hasText: 'Tarp' }).tap();
        await expect(page).toHaveURL(/\?gear=/);
        await expect(panel).toBeVisible();
        const menu = getLayers(page).and(page.locator(':not(.form-panel)'));
        await panel.locator('button[aria-haspopup="true"]').last().tap();
        await expect(menu).toHaveCount(1);
        await pressBack(page);
        await expect(menu).toHaveCount(0);
        await expect(panel).toBeVisible();
        await expect(page).toHaveURL(/\?gear=/);

        // unsaved content: asks first, and back means keep editing
        await panel.getByRole('button', { name: 'Edit', exact: true }).tap();
        await getField(page, 'category').tap();
        await expect(panel.getByRole('listbox')).toBeVisible();
        await pressBack(page);
        await expect(panel.getByRole('listbox')).toHaveCount(0);
        await getField(page, 'name').fill('Not saved');
        await pressBack(page);
        await expect(getPrompt(page)).toBeVisible();
        await pressBack(page);
        await expect(getPrompt(page)).toHaveCount(0);
        await expect(getField(page, 'name')).toHaveValue('Not saved');
        await getField(page, 'name').fill('Tarp');

        await pressBack(page);
        await expect(panel).toHaveCount(0);
        await expect(page).toHaveURL(/\/gears$/);
    });

    test('creating a consumable, also on a wide tablet', async ({ page }) => {
        await signInWithEmulator(page);
        await page.goto('/trips');
        await page
            .getByRole('button', { name: /Create Trip/i })
            .first()
            .tap();
        const tripDialog = getLayers(page);
        await tripDialog.locator('input').first().fill('Back Trip');
        await tripDialog.getByRole('button', { name: /^Create$/ }).tap();
        await page.getByText('Back Trip').tap();
        await expect(page).toHaveURL(/\/trip\/[^/]+$/);
        const tripUrl = page.url();

        const panel = getPanel(page);
        const checkPanel = async () => {
            await expect(panel).toContainText('Create Consumable');
            await getField(page, 'name').fill('Water');
            await pressBack(page);
            await expect(getPrompt(page)).toBeVisible();
            await pressBack(page);
            await expect(getPrompt(page)).toHaveCount(0);
            await expect(getField(page, 'name')).toHaveValue('Water');
            await getField(page, 'name').fill('');
            await pressBack(page);
            await expect(panel).toHaveCount(0);
            expect(page.url()).toBe(tripUrl);
        };
        const openConsumable = () =>
            page
                .getByRole('heading', { name: 'Consumables', exact: true })
                .locator('xpath=following::button[1]')
                .tap();
        await openConsumable();
        await getField(page, 'category').tap();
        await expect(panel.getByRole('listbox')).toBeVisible();
        await pressBack(page);
        await expect(panel.getByRole('listbox')).toHaveCount(0);
        await checkPanel();

        await page.setViewportSize({ width: 1280, height: 800 });
        await page.reload();
        await openConsumable();
        await checkPanel();
    });
});
