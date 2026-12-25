import { test, expect, devices, type Page } from '@playwright/test';
import {
    AUTH_EMULATOR_URL,
    isEmulatorRunning,
    signInWithEmulator,
} from './emulator';

test.use({
    ...devices['Pixel 7'],
    viewport: { width: 390, height: 844 },
});

const getPanel = (page: Page) => page.locator('.form-panel[data-state="open"]');
const clickBack = (page: Page) =>
    page
        .locator('header')
        .getByRole('button', { name: /^Back/ })
        .filter({ visible: true })
        .click();

const createTrip = async (page: Page, title: string) => {
    await page.goto('/trips');
    await page
        .getByRole('button', { name: /Create Trip/i })
        .first()
        .click();
    await getPanel(page)
        .locator('.form-field', { hasText: /^Name/ })
        .locator('input')
        .first()
        .fill(title);
    await getPanel(page)
        .getByRole('button', { name: /^(Save|Create)$/ })
        .click();
    await expect(getPanel(page)).toHaveCount(0);
};

const createGear = async (page: Page, name: string) => {
    await page.goto('/gears');
    await page
        .getByRole('button', { name: /Create Gear/i })
        .first()
        .click();
    await getPanel(page)
        .locator('[data-field="name"] input:not(.field-stop)')
        .fill(name);
    await getPanel(page)
        .getByRole('button', { name: 'Save', exact: true })
        .click();
    await page
        .getByRole('button', { name: 'Save & Close', exact: true })
        .click();
    await expect(getPanel(page)).toHaveCount(0);
};

const addFromGears = async (page: Page, name: string) => {
    // the + of the gear section, the first one of the trip
    await page
        .getByRole('heading', { name: 'Gear', exact: true })
        .locator('xpath=ancestor::*[.//button][1]')
        .getByRole('button')
        .first()
        .click();
    await page.getByRole('button', { name: /From Gears/ }).click();
    const selector = page.locator('[role="dialog"][data-state="open"]');
    await expect(
        selector.getByRole('button', { name: /^Select All/ }),
    ).toBeVisible();
    await selector.getByText(name).click();
    await expect(selector).toContainText(/1 gear selected · /i);
    await selector
        .getByRole('button', { name: /^Add/ })
        .filter({ visible: true })
        .last()
        .click();
    await expect(selector).toHaveCount(0);
    await expect(
        page.getByRole('row', { name: new RegExp(name) }),
    ).toBeVisible();
};

test.describe('Back buttons and dialog backdrops', () => {
    test.beforeAll(async () => {
        const running = await isEmulatorRunning();
        if (!running) {
            if (process.env.REQUIRE_EMULATOR === 'true') {
                throw new Error(
                    `Firebase Auth emulator not reachable at ${AUTH_EMULATOR_URL}.`,
                );
            }
            test.skip(true, 'Firebase Emulators not running.');
        }
    });

    test('back returns to the previous page, a direct link to the parent', async ({
        page,
    }) => {
        await signInWithEmulator(page);
        await createTrip(page, 'Back Trip');
        await page.goto('/trips');
        await page.getByText('Back Trip').click();
        await expect(page).toHaveURL(/\/trip\/[^/]+$/);
        const tripUrl = page.url();

        // a direct link: the parents, without leading back to the child
        await page.goto(`${tripUrl}/packing`);
        await clickBack(page);
        await expect(page).toHaveURL(tripUrl);
        await clickBack(page);
        await expect(page).toHaveURL(/\/trips$/);
    });

    test('back from a trip opened from a gear returns to the gear', async ({
        page,
    }) => {
        await signInWithEmulator(page);
        await createGear(page, 'Back Tent');
        await createTrip(page, 'Other Trip');
        await createTrip(page, 'Back Trip');
        // the same gear in two trips
        for (const title of ['Other Trip', 'Back Trip']) {
            await page.goto('/trips');
            await page.getByText(title).click();
            await expect(page).toHaveURL(/\/trip\/[^/]+$/);
            await addFromGears(page, 'Back Tent');
        }

        await page.getByText('Back Tent').first().click();
        await expect(page).toHaveURL(/\?gear=/);
        const gearUrl = page.url();
        // the trip of the page itself leads nowhere
        await expect(getPanel(page)).toContainText('This trip');
        await expect(
            getPanel(page).getByRole('link', { name: /Back Trip/ }),
        ).toHaveCount(0);
        await page.evaluate(() => {
            const { classList } = document.documentElement;
            new MutationObserver(() => {
                const name = [...classList].find((c) => /^eg-vt-/.test(c));
                if (name) document.body.dataset.lastMove = name;
            }).observe(document.documentElement, {
                attributeFilter: ['class'],
            });
        });
        const expectMove = (name: string) =>
            expect(page.locator('body')).toHaveAttribute(
                'data-last-move',
                name,
            );
        await getPanel(page)
            .getByRole('link', { name: /Other Trip/ })
            .click();
        await expect(page).not.toHaveURL(gearUrl);
        await expect(page).toHaveURL(/\/trip\/[^/?]+$/);
        await expectMove('eg-vt-push');
        await clickBack(page);
        await expect(page).toHaveURL(gearUrl);
        await expectMove('eg-vt-pop');
        await expect(getPanel(page)).toBeVisible();
    });

    test('the backdrop closes a dialog, or asks about unsaved content', async ({
        browser,
        baseURL,
    }) => {
        const context = await browser.newContext({
            baseURL,
            locale: 'en-US',
            viewport: { width: 1440, height: 900 },
        });
        const page = await context.newPage();
        await signInWithEmulator(page);
        await page.goto('/gears');
        const open = () =>
            page
                .getByRole('button', { name: /Create Gear/i })
                .first()
                .click();
        const clickBackdrop = () => page.mouse.click(20, 450);
        const name = getPanel(page).locator(
            '[data-field="name"] input:not(.field-stop)',
        );

        await open();
        await expect(name).toBeFocused();
        await clickBackdrop();
        await expect(getPanel(page)).toHaveCount(0);

        await open();
        await name.fill('Unsaved');
        await clickBackdrop();
        await page.getByRole('button', { name: 'Keep Editing' }).click();
        await expect(name).toHaveValue('Unsaved');
        await context.close();
    });
});
