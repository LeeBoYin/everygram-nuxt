import { expect, test, type Page } from '@playwright/test';
import {
    AUTH_EMULATOR_URL,
    isEmulatorRunning,
    signInWithEmulator,
} from './emulator';

const createTrip = async (page: Page, title: string) => {
    await page.goto('/trips');
    await page
        .getByRole('button', { name: /Create Trip/i })
        .first()
        .click();
    const dialog = page.locator('[role="dialog"][data-state="open"]');
    await dialog.locator('input').first().fill(title);
    await dialog.getByRole('button', { name: /^Create$/ }).click();
    await page.getByText(title).click();
    await expect(page).toHaveURL(/\/trip\/[^/]+$/);
};
const getTitle = (page: Page) => page.getByRole('heading', { level: 1 });
const getTitleInput = (page: Page) => page.locator('h1 textarea');
const getDescriptionInput = (page: Page) =>
    page.getByRole('textbox', { name: 'Description' });
/**
 * The chip of the change before is still there while it fades out, and even
 * takes clicks: waits for it to be gone.
 */
const getStatus = async (page: Page) => {
    await expect(page.locator('.status-chip-leave-active')).toHaveCount(0);
    return page.locator('.status-chip');
};
const expectStatus = async (page: Page, text: string) =>
    expect(await getStatus(page)).toContainText(text);
const clickUndo = async (page: Page) =>
    (await getStatus(page)).getByRole('button').click();

test.use({ actionTimeout: 10_000 });

test.describe('Header of a trip (Firebase Emulators)', () => {
    test.beforeAll(async () => {
        if (await isEmulatorRunning()) return;
        if (process.env.REQUIRE_EMULATOR === 'true') {
            throw new Error(
                `Firebase Auth emulator not reachable at ${AUTH_EMULATOR_URL}.`,
            );
        }
        test.skip(true, 'Firebase Emulators not running');
    });

    test('desktop: edits the title, dates and description in place', async ({
        page,
    }) => {
        await signInWithEmulator(page);
        await createTrip(page, 'Header Trip');

        // the title: Enter saves, undo takes it back, empty stays open
        await getTitle(page).getByRole('button').click();
        await getTitleInput(page).fill('Renamed Trip');
        await page.keyboard.press('Enter');
        await expect(getTitle(page)).toHaveText('Renamed Trip');
        await expectStatus(page, 'Saved');
        await clickUndo(page);
        await expect(getTitle(page)).toHaveText('Header Trip');
        await getTitle(page).getByRole('button').click();
        await getTitleInput(page).fill(' ');
        await page.keyboard.press('Enter');
        await expect(getTitle(page)).toContainText('Name is a required field');
        await getTitleInput(page).fill('Final Trip');
        await page.locator('img[alt="Trip Banner Image"]').first().click();
        await expect(getTitle(page)).toHaveText('Final Trip');

        // the dates: only saved when both are chosen
        await page.getByRole('button', { name: 'Add Dates' }).click();
        const popover = page.locator('[role="dialog"][data-state="open"]');
        await popover.first().getByText('Multi Days').click();
        const dates = popover.first().locator('input');
        await expect(dates).toHaveCount(2);
        const chooseDay = async (day: string) => {
            await popover
                .last()
                .locator(
                    '[data-reka-calendar-cell-trigger]:not([data-outside-view])',
                )
                .getByText(day, { exact: true })
                .click();
        };
        await dates.first().click();
        await chooseDay('10');
        await dates.last().click();
        await chooseDay('12');
        // the calendar would take the key while it closes
        await expect(
            page.locator('[data-reka-calendar-cell-trigger]'),
        ).toHaveCount(0);
        await page.keyboard.press('Escape');
        await expect(page.locator('.trip-date')).toContainText('/10 ~ ');
        await expectStatus(page, 'Saved');

        // undoing the first dates removes them
        await clickUndo(page);
        await expect(
            page.getByRole('button', { name: 'Add Dates' }),
        ).toBeVisible();

        // the description: links work, leaving it saves it
        await page.getByRole('button', { name: 'Add Description' }).click();
        await getDescriptionInput(page).fill(
            'See [the map](https://example.com/map)',
        );
        await page.getByRole('heading', { name: 'Pack Weight' }).click();
        const link = page.getByRole('link', { name: 'the map' });
        await expect(link).toBeVisible();
        await expect(getDescriptionInput(page)).toHaveCount(0);

        await expectStatus(page, 'Saved');
        await page.reload();
        await expect(getTitle(page)).toHaveText('Final Trip');
        await expect(link).toBeVisible();
    });

    test('desktop: clears the dates, removes the cover, shares from the list', async ({
        page,
    }) => {
        await signInWithEmulator(page);
        await createTrip(page, 'Cover Trip');

        // clearing the date removes it
        await page.getByRole('button', { name: 'Add Dates' }).click();
        const popover = page.locator('[role="dialog"][data-state="open"]');
        await popover.first().locator('input').click();
        await popover
            .last()
            .locator(
                '[data-reka-calendar-cell-trigger]:not([data-outside-view])',
            )
            .getByText('10', { exact: true })
            .click();
        await expect(page.locator('.trip-date')).toContainText('/10');
        // the calendar would take the key while it closes
        await expect(
            page.locator('[data-reka-calendar-cell-trigger]'),
        ).toHaveCount(0);
        await page.locator('.trip-date').click();
        await popover.getByRole('button', { name: 'Clear date' }).click();
        await page.keyboard.press('Escape');
        await expect(
            page.getByRole('button', { name: 'Add Dates' }),
        ).toBeVisible();

        // a cover can be removed again
        const cover = page.locator('img[alt="Trip Banner Image"]').first();
        const png = await cover.screenshot();
        await page.locator('.group\\/cover input[type="file"]').setInputFiles({
            name: 'cover.png',
            mimeType: 'image/png',
            buffer: png,
        });
        const remove = page.getByRole('button', { name: 'Remove Cover' });
        await expect(remove).toBeAttached({ timeout: 20_000 });
        await cover.hover();
        await remove.click();
        await page
            .getByRole('alertdialog')
            .or(page.getByRole('dialog'))
            .getByRole('button', { name: 'Remove Cover' })
            .click();
        await expect(
            page.getByRole('button', { name: 'Add Cover' }),
        ).toBeVisible();

        // shares it from the menu of the list
        await page.goto('/trips');
        const openMenu = () =>
            page.locator('.trip-card button[aria-haspopup]').first().click();
        await openMenu();
        await page.getByRole('menuitem', { name: 'Share' }).click();
        await page.getByRole('button', { name: /^Publish$/ }).click();
        await expect(
            page.getByRole('button', { name: 'Unpublish' }),
        ).toBeVisible({ timeout: 20_000 });
        await page.keyboard.press('Escape');
        await expect(page.locator('.trip-card')).toContainText('Published');
        await openMenu();
        await expect(
            page.getByRole('menuitem', { name: 'Published' }),
        ).toBeVisible();
    });

    test('mobile: edits the trip in a sheet', async ({ browser }) => {
        const context = await browser.newContext({
            viewport: { width: 390, height: 844 },
            locale: 'en-US',
            hasTouch: true,
            isMobile: true,
        });
        const page = await context.newPage();
        await signInWithEmulator(page);
        await createTrip(page, 'Phone Trip');
        await expect(getTitle(page).getByRole('button')).toHaveCount(0);
        await expect(
            page.getByRole('button', { name: 'Add Cover' }),
        ).toBeVisible();
        const openEditor = async () => {
            await page
                .locator('header button[aria-haspopup="true"]')
                .last()
                .click();
            await expect(page.getByText('Change Cover Photo')).toHaveCount(0);
            await page.getByText('Edit Trip Information').click();
        };
        const sheet = page.locator('.form-panel--sheet');
        await openEditor();
        await sheet.locator('input').first().fill('Renamed Phone Trip');
        await sheet.getByText('One Day', { exact: true }).click();
        await sheet.locator('input[type="date"]').fill('2026-10-10');
        await sheet.getByRole('button', { name: 'Save' }).click();
        await expect(sheet).toHaveCount(0);
        await expect(getTitle(page)).toHaveText('Renamed Phone Trip');
        await expect(page.locator('.trip-date')).toContainText('2026/10/10');

        // clearing the date removes it
        await openEditor();
        await sheet.getByRole('button', { name: 'Clear date' }).click();
        await sheet.getByRole('button', { name: 'Save' }).click();
        await expect(page.locator('.trip-date')).toHaveCount(0);
        await context.close();
    });
});
