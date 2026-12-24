import {
    devices,
    expect,
    test,
    type Locator,
    type Page,
} from '@playwright/test';
import {
    AUTH_EMULATOR_URL,
    isEmulatorRunning,
    signInWithEmulator,
} from './emulator';

const getOpenDialog = (page: Page) =>
    page.locator('[role="dialog"][data-state="open"]').last();
const getLightbox = (page: Page) =>
    page.locator('[role="dialog"][data-state="open"]', {
        has: page.locator('.photo-lightbox'),
    });
const getSlide = (page: Page) =>
    page.locator('.photo-lightbox__track > :not([inert])');
/** The photo itself, without the black bars around it */
const getPhotoBox = async (page: Page) => {
    const image = getSlide(page).locator('img').first();
    await expect
        .poll(async () => (await image.boundingBox())?.width ?? 0)
        .toBeGreaterThan(100);
    return (await image.boundingBox())!;
};
/** Dialogs still take clicks while they fade out. */
const waitForOnlyLightbox = (page: Page) =>
    expect(page.locator('[role="dialog"][data-state]')).toHaveCount(1);
const clickPhoto = async (page: Page, x: number, y: number) => {
    await waitForOnlyLightbox(page);
    const box = await getPhotoBox(page);
    await page.mouse.click(box.x + box.width * x, box.y + box.height * y);
};
/** The number and the photo on the screen belong together */
const expectPhoto = async (page: Page, position: string) => {
    await expect(getLightbox(page)).toContainText(position);
    await expect(getSlide(page)).toBeInViewport({ ratio: 0.9 });
};
const getLabel = (page: Page, text: string) =>
    getSlide(page).locator('span.photo-tag__part', { hasText: text });
const getThumbnails = (scope: Page | Locator) =>
    scope.getByRole('button', { name: /^View photo/ });

const createGear = async (page: Page, name: string, weight: string) => {
    await page.goto('/gears');
    await page
        .getByRole('button', { name: /Create Gear/i })
        .first()
        .click();
    const panel = page.locator('.form-panel[data-state="open"]');
    await panel.locator('[data-field="name"] input').first().fill(name);
    await panel.locator('[data-field="weight"] input').first().fill(weight);
    await panel.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(panel).toHaveCount(0);
};

const createTrip = async (page: Page) => {
    await page.goto('/trips');
    await page
        .getByRole('button', { name: /Create Trip/i })
        .first()
        .click();
    await getOpenDialog(page)
        .locator('.form-field', { hasText: /^Name/ })
        .locator('input')
        .first()
        .fill('Photo Trip');
    await getOpenDialog(page)
        .getByRole('button', { name: /^Create$/ })
        .click();
    await page.getByText('Photo Trip').click();
    await expect(page).toHaveURL(/\/trip\/[^/]+$/);
};

/** Different colors, to tell the photos apart */
const createPhotoFile = async (
    page: Page,
    color: string,
    [width, height]: [number, number],
) => {
    const dataUrl = await page.evaluate(
        ({ color, width, height }) => {
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const context = canvas.getContext('2d')!;
            const gradient = context.createLinearGradient(0, 0, width, height);
            gradient.addColorStop(0, color);
            gradient.addColorStop(1, '#dfe7ea');
            context.fillStyle = gradient;
            context.fillRect(0, 0, width, height);
            return canvas.toDataURL('image/png');
        },
        { color, width, height },
    );
    return {
        name: `${color}.png`,
        mimeType: 'image/png',
        buffer: Buffer.from(dataUrl.split(',')[1]!, 'base64'),
    };
};

// two objects which are easy to outline, positions relative to the photo
const BAG = { x: 0.3, y: 0.5, size: 0.3 };
const CUP = { x: 0.8, y: 0.6 };
const createObjectsFile = async (page: Page) => {
    const dataUrl = await page.evaluate(() => {
        const canvas = document.createElement('canvas');
        canvas.width = 1600;
        canvas.height = 1200;
        const context = canvas.getContext('2d')!;
        context.fillStyle = '#8a9a6b';
        context.fillRect(0, 0, 1600, 1200);
        context.fillStyle = '#c0392b';
        context.fillRect(240, 360, 480, 480);
        context.fillStyle = '#1b2a49';
        context.beginPath();
        context.arc(1280, 720, 90, 0, Math.PI * 2);
        context.fill();
        return canvas.toDataURL('image/png');
    });
    return {
        name: 'objects.png',
        mimeType: 'image/png',
        buffer: Buffer.from(dataUrl.split(',')[1]!, 'base64'),
    };
};

// one missing element should not use up the time of the whole test
test.use({ actionTimeout: 10_000 });

test.describe('Trip photos and gear tags (Firebase Emulators)', () => {
    test.beforeAll(async () => {
        if (await isEmulatorRunning()) return;
        if (process.env.REQUIRE_EMULATOR === 'true') {
            throw new Error(
                `Firebase Auth emulator not reachable at ${AUTH_EMULATOR_URL}.`,
            );
        }
        test.skip(true, 'Firebase Emulators not running');
    });

    test('make a share image of a tagged photo', async ({ page }) => {
        test.setTimeout(120_000);
        await signInWithEmulator(page);
        const pageErrors: string[] = [];
        page.on('pageerror', (error) => pageErrors.push(error.message));

        await createGear(page, 'Share Tent', '850');
        await createTrip(page);
        await page
            .getByTestId('trip-photo-input')
            .setInputFiles([
                await createPhotoFile(page, '#2f5d50', [1200, 1600]),
            ]);
        await expect(getThumbnails(page)).toHaveCount(1, { timeout: 40_000 });
        await getThumbnails(page).first().click();
        const lightbox = getLightbox(page);
        const openShare = lightbox.getByRole('button', {
            name: 'Share as Image',
        });
        await expect(openShare).toHaveCount(0); // nothing is tagged yet
        await lightbox.getByRole('button', { name: 'Tag Gears' }).click();
        await clickPhoto(page, 0.3, 0.4);
        await getOpenDialog(page).getByText('Share Tent').click();
        await getOpenDialog(page)
            .getByRole('button', { name: 'Base Gears' })
            .click();
        await expect(getLabel(page, 'Share Tent')).toBeVisible();
        await waitForOnlyLightbox(page);
        await page.keyboard.press('Escape');
        await openShare.click();

        const editor = page.getByTestId('photo-share-editor');
        const shareButton = editor.getByTestId('share-image');
        /** The size of the image which the button saves */
        const downloadSize = async () => {
            await expect(shareButton).toBeEnabled();
            const [download] = await Promise.all([
                page.waitForEvent('download'),
                shareButton.click(),
            ]);
            const chunks: Buffer[] = [];
            for await (const chunk of await download.createReadStream()) {
                chunks.push(chunk as Buffer);
            }
            return page.evaluate(async (base64) => {
                const image = new Image();
                image.src = `data:image/jpeg;base64,${base64}`;
                await image.decode();
                return [image.naturalWidth, image.naturalHeight];
            }, Buffer.concat(chunks).toString('base64'));
        };
        const chooseFormat = async (name: string) => {
            await editor.getByTestId('share-format').click();
            await page.getByRole('menuitemcheckbox', { name }).click();
            await expect(page.getByRole('menu')).toHaveCount(0);
        };

        expect(await downloadSize()).toEqual([1080, 1920]);
        await editor.getByRole('button', { name: 'Numbered list' }).click();
        await editor.getByRole('button', { name: 'Dark', exact: true }).click();
        await chooseFormat('Post 4:3');
        expect(await downloadSize()).toEqual([1080, 1440]);
        await chooseFormat('Original');
        await expect(
            editor.getByRole('button', { name: 'Numbered list' }),
        ).toHaveCount(0);
        expect(await downloadSize()).toEqual([1200, 1600]);

        await editor
            .getByRole('button', { name: 'Hide the label of Share Tent' })
            .click();
        await editor
            .getByRole('button', { name: 'Show the label of Share Tent' })
            .click();
        await expect(
            editor.getByRole('button', {
                name: 'Hide the label of Share Tent',
            }),
        ).toBeVisible();

        await editor.getByRole('button', { name: 'Close' }).click();
        await expect(editor).toHaveCount(0);
        await expect(lightbox).toBeVisible();
        expect(pageErrors).toEqual([]);
    });

    test('upload, tag, find by gear, share and remove', async ({
        page,
        browser,
    }) => {
        test.setTimeout(180_000);
        await signInWithEmulator(page);
        const pageErrors: string[] = [];
        page.on('pageerror', (error) => pageErrors.push(error.message));

        await createGear(page, 'Photo Tent', '850');
        await createGear(page, 'Photo Jacket', '300');
        await createTrip(page);
        const tripId = page.url().split('/trip/')[1]!;
        await page
            .getByRole('button', { name: /Add From Gears/i })
            .first()
            .click();
        await getOpenDialog(page).getByText('Photo Tent').click();
        await getOpenDialog(page)
            .getByRole('button', { name: /Add To Trip/i })
            .click();
        await expect(page.locator('[role="dialog"][data-state]')).toHaveCount(
            0,
        );

        // 1. upload: only as many as there is place for
        await expect(
            page.getByRole('button', { name: /Add Trip Photos/ }),
        ).toBeVisible();
        await page
            .getByTestId('trip-photo-input')
            .setInputFiles([
                await createPhotoFile(page, '#2f5d50', [2400, 1600]),
                await createPhotoFile(page, '#7a4b2a', [1200, 1800]),
                await createPhotoFile(page, '#27466b', [2000, 1500]),
                await createPhotoFile(page, '#5d2f5a', [800, 600]),
            ]);
        await expect(
            page.getByText('Up to 3 photos per trip', { exact: false }).first(),
        ).toBeVisible();
        await expect(getThumbnails(page)).toHaveCount(3, { timeout: 40_000 });
        await expect(
            page.getByRole('button', { name: 'Add Photo', exact: true }),
        ).toHaveCount(0);

        // 2. tag a gear of the trip
        await getThumbnails(page).first().click();
        const lightbox = getLightbox(page);
        const large = getSlide(page).locator('img').nth(1);
        await expect
            .poll(() =>
                large.evaluate((img: HTMLImageElement) => img.naturalWidth),
            )
            .toBe(1600); // not larger than it has to be
        await lightbox.getByRole('button', { name: 'Tag Gears' }).click();
        await clickPhoto(page, 0.3, 0.4);
        await expect(getOpenDialog(page)).toContainText('In This Trip');
        await getOpenDialog(page).getByText('Photo Tent').click();
        await expect(getLabel(page, 'Photo Tent')).toBeVisible();

        // 3. tag another gear, which is added to the trip as well
        await clickPhoto(page, 0.7, 0.6);
        await getOpenDialog(page).getByText('Photo Jacket').click();
        await getOpenDialog(page)
            .getByRole('button', { name: 'Worn Gears' })
            .click();
        await expect(getLabel(page, 'Photo Jacket')).toBeVisible();
        await expect(page.locator('.status-chip')).toContainText(
            'added to the trip',
        );

        // also with only the keyboard: in the middle, to be moved from there
        await waitForOnlyLightbox(page);
        await getSlide(page).getByRole('button', { name: 'Tag Gears' }).focus();
        await page.keyboard.press('Enter');
        await expect(getOpenDialog(page)).toContainText('Select a Gear to Tag');
        await page.keyboard.press('Escape');

        // 4. drag, remove and undo
        await waitForOnlyLightbox(page);
        const box = await getPhotoBox(page);
        const label = getLabel(page, 'Photo Tent');
        const before = (await label.boundingBox())!;
        await page.mouse.move(before.x + 20, before.y + 10);
        await page.mouse.down();
        await page.mouse.move(
            before.x + 20 + box.width * 0.2,
            before.y + 10 + box.height * 0.3,
            { steps: 5 },
        );
        await page.mouse.up();
        await expect
            .poll(async () => (await label.boundingBox())!.y - before.y)
            .toBeGreaterThan(box.height * 0.25);
        await expect(page.locator('[role="dialog"][data-state]')).toHaveCount(
            1,
        ); // dragging didn't ask for a new tag
        await label.getByRole('button', { name: /Remove the tag/ }).click();
        await expect(label).toHaveCount(0);
        await page.getByRole('button', { name: 'Undo' }).click();
        await expect(label).toBeVisible();

        await waitForOnlyLightbox(page);

        // 5. Escape leaves the editing, then the photo
        await page.keyboard.press('Escape');
        await expect(
            lightbox.getByRole('button', { name: 'Tag Gears' }),
        ).toBeVisible();
        await page.keyboard.press('ArrowRight');
        await expectPhoto(page, '2 / 3');
        await page.keyboard.press('ArrowLeft');
        await expectPhoto(page, '1 / 3');

        // 6. sort, and keep everything after a reload
        await lightbox.locator('button[aria-haspopup="true"]').click();
        await page.getByRole('menuitem', { name: 'Move Later' }).click();
        await expectPhoto(page, '2 / 3');
        await expect(getLabel(page, 'Photo Tent')).toBeVisible();
        await expect(page.getByRole('menu')).toHaveCount(0);
        await page.keyboard.press('Escape');
        await expect(lightbox).toHaveCount(0);
        await page.reload();
        await expect(getThumbnails(page)).toHaveCount(3);
        await expect(getThumbnails(page).nth(1)).toContainText('2');
        await expect(
            page.getByRole('row', { name: /Photo Jacket/ }),
        ).toBeVisible();

        // 7. all photos of a gear
        await page.goto('/gears');
        await page
            .locator('.gear-card-horizontal', { hasText: 'Photo Tent' })
            .click();
        const panel = page.locator('.form-panel[data-state="open"]');
        await expect(panel).toContainText('Photos in Action');
        await expect(getThumbnails(panel)).toHaveCount(1);
        await getThumbnails(panel).scrollIntoViewIfNeeded();
        await getThumbnails(panel).click();
        await expect(getLabel(page, 'Photo Tent')).toBeVisible();
        await getLightbox(page)
            .getByRole('link', { name: 'Photo Trip' })
            .click();
        await expect(page).toHaveURL(new RegExp(`/trip/${tripId}$`));
        await expect(getLightbox(page)).toHaveCount(0);

        // 8. a public trip shows its photos to everyone
        await page.getByRole('button', { name: /\bShare$/i }).click();
        await page.getByRole('button', { name: /^Publish$/i }).click();
        await expect(
            page.getByRole('button', { name: /Unpublish/i }),
        ).toBeVisible({ timeout: 20_000 });
        const visitorContext = await browser.newContext({
            viewport: { width: 390, height: 844 },
            locale: 'en-US',
        });
        const visitor = await visitorContext.newPage();
        const visitorErrors: string[] = [];
        visitor.on('pageerror', (error) => visitorErrors.push(error.message));
        visitor.on('console', (message) => {
            if (/hydration/i.test(message.text()))
                visitorErrors.push(message.text());
        });
        await expect
            .poll(
                async () =>
                    (await visitor.goto(`/trip-share/${tripId}`))?.status(),
                { timeout: 20_000 },
            )
            .toBe(200);
        await visitor.waitForLoadState('networkidle');
        await expect(getThumbnails(visitor)).toHaveCount(3);
        await getThumbnails(visitor).first().scrollIntoViewIfNeeded();
        await getThumbnails(visitor).nth(1).click();
        await expect(getLabel(visitor, 'Photo Tent')).toBeVisible();
        await expect(
            getLightbox(visitor).getByRole('button', { name: 'Tag Gears' }),
        ).toHaveCount(0);
        expect(visitorErrors).toEqual([]);
        await visitorContext.close();
        await page.keyboard.press('Escape');

        // 9. removing a tagged gear from the trip asks first
        const row = page.getByRole('row', { name: /Photo Tent/ });
        await row.getByRole('button').last().click();
        await page.getByRole('menuitem', { name: 'Remove From Trip' }).click();
        await expect(getOpenDialog(page)).toContainText('has 1 photo tag');
        await getOpenDialog(page)
            .getByRole('button', { name: 'Remove', exact: true })
            .click();
        await expect(row).toHaveCount(0);
        await expect(getThumbnails(page).nth(1)).toContainText('1');

        // 10. delete a photo
        await getThumbnails(page).last().click();
        await getLightbox(page).locator('button[aria-haspopup="true"]').click();
        await page.getByRole('menuitem', { name: 'Remove Photo' }).click();
        await page
            .getByRole('dialog', { name: 'Remove Photo' })
            .getByRole('button', { name: 'Remove', exact: true })
            .click();
        await expectPhoto(page, '2 / 2');
        await getLightbox(page).getByRole('button', { name: 'Close' }).click();
        await expect(getThumbnails(page)).toHaveCount(2);
        await expect(
            page.getByRole('button', { name: 'Add Photo', exact: true }),
        ).toBeVisible();

        expect(pageErrors).toEqual([]);
    });

    // the outlines come from the real model in functions-vision
    test('outline of a tagged gear, and photos cropped to it', async ({
        page,
        browser,
    }) => {
        test.setTimeout(150_000);
        await signInWithEmulator(page);
        const pageErrors: string[] = [];
        page.on('pageerror', (error) => pageErrors.push(error.message));
        await createGear(page, 'Outline Bag', '850');
        await createGear(page, 'Outline Cup', '90');
        await createTrip(page);
        const tripId = page.url().split('/trip/')[1]!;
        await page
            .getByTestId('trip-photo-input')
            .setInputFiles(await createObjectsFile(page));
        await expect(getThumbnails(page)).toHaveCount(1, { timeout: 30_000 });
        await getThumbnails(page).first().click();
        await getLightbox(page)
            .getByRole('button', { name: 'Tag Gears' })
            .click();
        for (const [name, x, y] of [
            ['Outline Bag', BAG.x, BAG.y],
            ['Outline Cup', CUP.x, CUP.y],
        ] as const) {
            await clickPhoto(page, x, y);
            await getOpenDialog(page).getByText(name).click();
            await getOpenDialog(page)
                .getByRole('button', { name: 'Base Gears' })
                .click();
            await expect(getLabel(page, name)).toBeVisible();
        }

        // 1. not while editing, then for the item under the mouse
        const outline = getSlide(page).locator('.photo-tag__outline');
        await expect(outline).toHaveCount(0);
        await getLightbox(page).getByRole('button', { name: 'Done' }).click();
        const box = await getPhotoBox(page);
        const hover = (x: number, y: number) =>
            page.mouse.move(box.x + box.width * x, box.y + box.height * y);
        await expect(async () => {
            await hover(0.02, 0.02);
            await hover(BAG.x - 0.1, BAG.y - 0.15); // far from its dot
            await expect(outline).toBeVisible({ timeout: 500 });
        }).toPass({ timeout: 40_000 });
        const shape = (await outline.locator('polygon').last().boundingBox())!;
        expect(
            Math.abs(shape.x + shape.width / 2 - (box.x + box.width * BAG.x)),
        ).toBeLessThan(box.width * 0.03);
        expect(Math.abs(shape.width - box.width * BAG.size)).toBeLessThan(
            box.width * 0.04,
        );
        const isDimmed = (scope: Page, name: string) =>
            getSlide(scope)
                .locator('.photo-tag--dimmed', { hasText: name })
                .count();
        expect(await isDimmed(page, 'Outline Cup')).toBe(1);
        expect(await isDimmed(page, 'Outline Bag')).toBe(0);
        await hover(0.02, 0.02);
        await expect(outline).toHaveCount(0);
        expect(await isDimmed(page, 'Outline Cup')).toBe(0);

        // 2. the photos of the gear are cropped to it, its outline shows at once
        await page.goto('/gears');
        await page
            .locator('.gear-card-horizontal', { hasText: 'Outline Bag' })
            .click();
        const tile = getThumbnails(
            page.locator('.form-panel[data-state="open"]'),
        );
        await tile.scrollIntoViewIfNeeded();
        const tileBox = (await tile.boundingBox())!;
        const imageBox = (await tile.locator('img').boundingBox())!;
        // the bag is in the middle of the tile, and fills most of it
        expect(
            Math.abs(
                imageBox.x +
                    imageBox.width * BAG.x -
                    (tileBox.x + tileBox.width / 2),
            ),
        ).toBeLessThan(tileBox.width * 0.05);
        const bagWidth = imageBox.width * BAG.size;
        expect(bagWidth / tileBox.width).toBeGreaterThan(0.65);
        expect(bagWidth / tileBox.width).toBeLessThan(0.9);
        expect(imageBox.width / imageBox.height).toBeCloseTo(4 / 3, 1);
        await tile.click();
        await expect(outline).toBeVisible();
        expect(await isDimmed(page, 'Outline Cup')).toBe(1);

        // 3. visitors get the outline as well
        await page.goto(`/trip/${tripId}`);
        await page.getByRole('button', { name: /\bShare$/i }).click();
        await page.getByRole('button', { name: /^Publish$/i }).click();
        await expect(
            page.getByRole('button', { name: /Unpublish/i }),
        ).toBeVisible({ timeout: 20_000 });
        const visitor = await browser.newPage({ locale: 'en-US' });
        await expect
            .poll(
                async () =>
                    (await visitor.goto(`/trip-share/${tripId}`))?.status(),
                { timeout: 20_000 },
            )
            .toBe(200);
        await visitor.waitForLoadState('networkidle');
        await getThumbnails(visitor).first().click();
        const visitorBox = await getPhotoBox(visitor);
        await visitor.mouse.move(
            visitorBox.x + visitorBox.width * (BAG.x - 0.1),
            visitorBox.y + visitorBox.height * (BAG.y - 0.15),
        );
        await expect(
            getSlide(visitor).locator('.photo-tag__outline'),
        ).toBeVisible();
        await visitor.close();

        // 4. on a phone, a tap on the gear shows its tag without the outline
        const phoneContext = await browser.newContext({
            ...devices['Pixel 7'],
            locale: 'en-US',
        });
        const phone = await phoneContext.newPage();
        await phone.goto(`/trip-share/${tripId}`);
        await phone.waitForLoadState('networkidle');
        await getThumbnails(phone).first().tap();
        const phoneBox = await getPhotoBox(phone);
        const tapBag = () =>
            phone.touchscreen.tap(
                phoneBox.x + phoneBox.width * (BAG.x - 0.1),
                phoneBox.y + phoneBox.height * (BAG.y - 0.15),
            );
        await tapBag();
        await expect.poll(() => isDimmed(phone, 'Outline Cup')).toBe(1);
        expect(await isDimmed(phone, 'Outline Bag')).toBe(0);
        await expect(
            getSlide(phone).locator('.photo-tag__outline'),
        ).toBeHidden();
        await tapBag();
        await expect.poll(() => isDimmed(phone, 'Outline Cup')).toBe(0);
        await phoneContext.close();

        expect(pageErrors).toEqual([]);
    });

    test('on a phone: tag from the bottom sheet, swipe and go back', async ({
        browser,
        baseURL,
    }) => {
        const context = await browser.newContext({
            ...devices['Pixel 7'],
            locale: 'en-US',
            baseURL,
        });
        const page = await context.newPage();
        page.setDefaultTimeout(10_000);
        await signInWithEmulator(page);
        await createTrip(page);
        await page
            .getByTestId('trip-photo-input')
            .setInputFiles([
                await createPhotoFile(page, '#2f5d50', [1500, 2000]),
                await createPhotoFile(page, '#27466b', [2000, 1500]),
            ]);
        await expect(getThumbnails(page)).toHaveCount(2, { timeout: 30_000 });

        await getThumbnails(page).first().tap();
        await getLightbox(page)
            .getByRole('button', { name: 'Tag Gears' })
            .tap();
        const box = await getPhotoBox(page);
        await waitForOnlyLightbox(page);
        await page.touchscreen.tap(
            box.x + box.width * 0.8,
            box.y + box.height * 0.5,
        );
        // nothing to choose from yet
        await expect(getOpenDialog(page)).toContainText('Select a Gear to Tag');
        await page.keyboard.press('Escape');
        await waitForOnlyLightbox(page);
        await expect(
            getLightbox(page).getByRole('button', { name: 'Done' }),
        ).toBeVisible(); // only the sheet has closed
        await getLightbox(page).getByRole('button', { name: 'Done' }).tap();

        const client = await context.newCDPSession(page);
        await client.send('Input.synthesizeScrollGesture', {
            x: 300,
            y: 400,
            xDistance: -280,
            speed: 1500,
        });
        await expectPhoto(page, '2 / 2');
        await getLightbox(page).getByRole('button', { name: 'Close' }).tap();
        await expect(getLightbox(page)).toHaveCount(0);
        await context.close();
    });
});
