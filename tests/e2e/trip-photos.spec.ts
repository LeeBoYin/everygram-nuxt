import {
    devices,
    expect,
    test,
    type Locator,
    type Page,
    type Response,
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
/** What a selected tag shows in place of its label */
const getCard = (page: Page) => page.locator('.photo-lightbox .photo-tag-card');
/**
 * The outline of the tag at this place is found a moment after tagging. Until
 * then the labels of a share image may still move.
 */
const waitForOutline = async (page: Page, x: number, y: number) => {
    const box = await getPhotoBox(page);
    const hover = (x: number, y: number) =>
        page.mouse.move(box.x + box.width * x, box.y + box.height * y);
    await expect(async () => {
        await hover(0.02, 0.02);
        await hover(x, y);
        await expect(getSlide(page).locator('.photo-tag__outline')).toBeVisible(
            { timeout: 500 },
        );
    }).toPass({ timeout: 40_000 });
};
const getThumbnails = (scope: Page | Locator) =>
    scope.getByRole('button', { name: /^View photo/ });

const createGear = async (
    page: Page,
    name: string,
    weight: string,
    { isPhone = false } = {},
) => {
    await page.goto('/gears');
    await page
        .getByRole('button', { name: /Create Gear/i })
        .first()
        .click();
    const panel = page.locator('.form-panel[data-state="open"]');
    await panel.locator('[data-field="name"] input').first().fill(name);
    await panel.locator('[data-field="weight"] input').first().fill(weight);
    await panel.getByRole('button', { name: 'Save', exact: true }).click();
    if (isPhone) {
        await page.getByRole('button', { name: 'Save & Close' }).click();
    }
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
    /** The middles of things to tag, relative to the photo */
    objects: { x: number; y: number }[] = [],
) => {
    const dataUrl = await page.evaluate(
        ({ color, width, height, objects }) => {
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const context = canvas.getContext('2d')!;
            const gradient = context.createLinearGradient(0, 0, width, height);
            gradient.addColorStop(0, color);
            gradient.addColorStop(1, '#dfe7ea');
            context.fillStyle = gradient;
            context.fillRect(0, 0, width, height);
            for (const object of objects) {
                const size = width * 0.3;
                context.fillStyle = '#c0392b';
                context.fillRect(
                    width * object.x - size / 2,
                    height * object.y - size / 2,
                    size,
                    size,
                );
            }
            return canvas.toDataURL('image/png');
        },
        { color, width, height, objects },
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

const PHOTO_LOCATION = 'GPS 25.0330 N, 121.5654 E';
/**
 * Smaller than what it is encoded to, and contains where it was taken. As large
 * as a gear photo: a file which has to be resized is never kept as it is.
 */
const createLocatedFile = async (page: Page) => {
    const dataUrl = await page.evaluate(() => {
        const canvas = document.createElement('canvas');
        canvas.width = 1280;
        canvas.height = 1280;
        const context = canvas.getContext('2d')!;
        for (let i = 0; i < 4000; i++) {
            context.fillStyle = `hsl(${(i * 47) % 360} 60% 50%)`;
            context.fillRect((i * 7919) % 1280, (i * 104729) % 1280, 40, 40);
        }
        return canvas.toDataURL('image/webp', 0.01);
    });
    const image = Buffer.from(dataUrl.split(',')[1]!, 'base64');
    const toChunk = (name: string, data: Buffer) => {
        const size = Buffer.alloc(4);
        size.writeUInt32LE(data.length);
        const padding = Buffer.alloc(data.length % 2);
        return Buffer.concat([Buffer.from(name), size, data, padding]);
    };
    // the header of a file with EXIF data: flags, then width and height - 1
    const header = Buffer.alloc(10);
    header.writeUInt8(0x08, 0);
    header.writeUIntLE(1279, 4, 3);
    header.writeUIntLE(1279, 7, 3);
    // a plain file has only the image after its first 12 bytes
    const imageChunks =
        image.toString('latin1', 12, 16) === 'VP8X'
            ? image.subarray(30)
            : image.subarray(12);
    const content = Buffer.concat([
        Buffer.from('WEBP'),
        toChunk('VP8X', header),
        imageChunks,
        toChunk('EXIF', Buffer.from(PHOTO_LOCATION)),
    ]);
    return {
        name: 'located.webp',
        mimeType: 'image/webp',
        buffer: toChunk('RIFF', content),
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

    test('gear photos are uploaded without where they were taken', async ({
        page,
    }) => {
        await signInWithEmulator(page);
        await page.goto('/gears');
        const uploads: Response[] = [];
        page.on('response', (response) => {
            const isUpload =
                response.request().method() === 'POST' &&
                response.url().includes(':9199/');
            if (isUpload) uploads.push(response);
        });
        const file = await createLocatedFile(page);
        expect(file.buffer.includes(PHOTO_LOCATION)).toBe(true);

        await page
            .getByRole('button', { name: /Create Gear/i })
            .first()
            .click();
        const panel = page.locator('.form-panel[data-state="open"]');
        const photoInput = panel.locator('input[type="file"]').first();
        const preview = panel.locator('.image-upload-box').first();

        // the browser can't encode it: the original is not used instead
        await page.evaluate(() => {
            const { toBlob } = HTMLCanvasElement.prototype;
            HTMLCanvasElement.prototype.toBlob = function (callback) {
                HTMLCanvasElement.prototype.toBlob = toBlob;
                callback(null);
            };
        });
        await photoInput.setInputFiles(file);
        await expect(
            page.getByText('Failed to upload the photo.').first(),
        ).toBeVisible();
        await expect(preview).toHaveCSS('background-image', 'none');

        await photoInput.setInputFiles(file);
        await expect(preview).toHaveCSS('background-image', /blob:/);
        await panel.locator('[data-field="name"] input').first().fill('Stove');
        await panel.locator('[data-field="weight"] input').first().fill('90');
        await panel.getByRole('button', { name: 'Save', exact: true }).click();
        await expect(panel).toHaveCount(0);
        expect(uploads).toHaveLength(1);
        const { bucket, name } = await uploads[0]!.json();
        const { origin } = new URL(uploads[0]!.url());
        const stored = await page.request.get(
            `${origin}/v0/b/${bucket}/o/${encodeURIComponent(name)}?alt=media`,
        );
        const uploaded = await stored.body();
        expect(uploaded.includes(PHOTO_LOCATION)).toBe(false);
        // otherwise the original would not have been used in the first place
        expect(uploaded.length).toBeGreaterThan(file.buffer.length);
    });

    test('make a share image of a tagged photo', async ({ page }) => {
        test.setTimeout(120_000);
        // some browsers can share files: saves them at first, shares at the end
        await page.addInitScript(() => {
            const state = window as unknown as {
                canShareFiles?: boolean;
                shared?: string[];
            };
            navigator.canShare = () => !!state.canShareFiles;
            navigator.share = async (data) => {
                state.shared = data?.files?.map(({ type }) => type);
            };
        });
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
        await expect(getCard(page)).toContainText('Share Tent');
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
            await editor.getByRole('tab', { name }).click();
        };

        const blurred = editor.getByRole('button', { name: 'Blurred photo' });
        await expect(blurred).toHaveAttribute('aria-pressed', 'true');
        expect(await downloadSize()).toEqual([1080, 1920]);
        await editor.getByRole('button', { name: 'Numbered list' }).click();
        await editor.getByRole('button', { name: 'Dark', exact: true }).click();
        await chooseFormat('Post');
        expect(await downloadSize()).toEqual([1080, 1350]);
        await blurred.click();
        await expect(blurred).toHaveAttribute('aria-pressed', 'true');
        expect(await downloadSize()).toEqual([1080, 1350]);

        // a label shows one or two of the brand, name and weight
        // the rest of the page has no roles while the menu is open
        const label = editor.locator('canvas');
        await expect(label).toHaveAttribute('aria-label', 'Share Tent 850 g');
        await editor.getByTestId('share-content').click();
        const field = (name: string) =>
            page.getByRole('menuitemcheckbox', { name, exact: true });
        await expect(field('Brand')).toBeDisabled();
        await field('Weight').click();
        await expect(label).toHaveAttribute('aria-label', 'Share Tent');
        await expect(field('Name')).toBeDisabled();
        await expect(field('Brand')).toBeEnabled();
        await field('Weight').click();
        await page.keyboard.press('Escape');
        await expect(page.getByRole('menu')).toHaveCount(0);

        await chooseFormat('Original');
        await expect(
            editor.getByRole('button', { name: 'Numbered list' }),
        ).toHaveCount(0);
        await expect(blurred).toHaveCount(0); // no background
        expect(await downloadSize()).toEqual([1200, 1600]);

        await editor
            .getByRole('button', { name: 'Hide the label of Share Tent' })
            .click();
        // it was the only one
        await editor.getByRole('button', { name: 'Show All Labels' }).click();
        await editor.getByRole('button', { name: 'Hide All Labels' }).click();
        await expect(label).toHaveAttribute('aria-label', '');
        await editor
            .getByRole('button', { name: 'Show the label of Share Tent' })
            .click();
        await expect(
            editor.getByRole('button', {
                name: 'Hide the label of Share Tent',
            }),
        ).toBeVisible();

        await page.evaluate(() => {
            (window as unknown as { canShareFiles: boolean }).canShareFiles =
                true;
        });
        await editor.getByRole('tab', { name: 'Story' }).click();
        await expect(shareButton).toHaveText('Share');
        await shareButton.click();
        expect(
            await page.evaluate(
                () => (window as unknown as { shared?: string[] }).shared,
            ),
        ).toEqual(['image/jpeg']);

        await editor
            .getByRole('button', { name: 'Close', exact: true })
            .click();
        await expect(editor).toHaveCount(0);
        await expect(lightbox).toBeVisible();
        expect(pageErrors).toEqual([]);
    });

    test('move the labels of a share image', async ({ page }) => {
        test.setTimeout(120_000);
        await signInWithEmulator(page);
        const pageErrors: string[] = [];
        page.on('pageerror', (error) => pageErrors.push(error.message));
        await createGear(page, 'Drag Tent', '850');
        await createGear(page, 'Drag Stove', '90');
        await createTrip(page);
        const items = [
            { name: 'Drag Tent', x: 0.3, y: 0.3 },
            { name: 'Drag Stove', x: 0.6, y: 0.7 },
        ];
        await page
            .getByTestId('trip-photo-input')
            .setInputFiles([
                await createPhotoFile(page, '#2f5d50', [1200, 1600], items),
            ]);
        await expect(getThumbnails(page)).toHaveCount(1, { timeout: 40_000 });
        await getThumbnails(page).first().click();
        const lightbox = getLightbox(page);
        await lightbox.getByRole('button', { name: 'Tag Gears' }).click();
        for (const { name, x, y } of items) {
            await clickPhoto(page, x, y);
            await getOpenDialog(page).getByText(name).click();
            await getOpenDialog(page)
                .getByRole('button', { name: 'Base Gears' })
                .click();
            await expect(getCard(page)).toContainText(name);
        }
        await waitForOnlyLightbox(page);
        await page.keyboard.press('Escape');
        for (const { x, y } of items) await waitForOutline(page, x, y);
        await lightbox.getByRole('button', { name: 'Share as Image' }).click();

        const editor = page.getByTestId('photo-share-editor');
        const shareButton = editor.getByTestId('share-image');
        const label = (name: string) =>
            editor.getByRole('button', { name: `Hide the label of ${name}` });
        const middleOf = async (target: Locator) => {
            const box = (await target.boundingBox())!;
            return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
        };
        const drag = async (target: Locator, to: { x: number; y: number }) => {
            const from = await middleOf(target);
            await page.mouse.move(from.x, from.y);
            await page.mouse.down();
            await page.mouse.move(to.x, to.y, { steps: 8 });
            await page.mouse.up();
        };
        const expectAt = async (
            target: Locator,
            to: { x: number; y: number },
        ) => {
            await expect
                .poll(async () => {
                    const { x, y } = await middleOf(target);
                    return Math.hypot(x - to.x, y - to.y);
                })
                .toBeLessThan(1.5);
        };
        const tent = label('Drag Tent');
        const stove = label('Drag Stove');
        await expect(shareButton).toBeEnabled();
        const automatic = await middleOf(tent);
        const stoveBefore = await middleOf(stove);

        // the label is moved, not hidden, and the other one stays
        const down = { x: automatic.x + 20, y: automatic.y + 50 };
        // without a loading state for every move
        await shareButton.evaluate((button: HTMLButtonElement) => {
            const state = window as unknown as { wasDisabled: boolean };
            state.wasDisabled = false;
            new MutationObserver(() => {
                state.wasDisabled ||= button.disabled;
            }).observe(button, { attributes: true });
        });
        await drag(tent, down);
        await expectAt(tent, down);
        await expectAt(stove, stoveBefore);
        await page.waitForTimeout(500);
        expect(
            await page.evaluate(
                () =>
                    (window as unknown as { wasDisabled: boolean }).wasDisabled,
            ),
        ).toBe(false);

        // the one below makes room
        await drag(tent, stoveBefore);
        await expectAt(tent, stoveBefore);
        const [a, b] = [
            (await tent.boundingBox())!,
            (await stove.boundingBox())!,
        ];
        expect(
            a.x + a.width <= b.x ||
                b.x + b.width <= a.x ||
                a.y + a.height <= b.y ||
                b.y + b.height <= a.y,
        ).toBe(true);

        // with the keyboard
        await tent.focus();
        await page.keyboard.press('Shift+ArrowLeft');
        await expect
            .poll(async () => (await middleOf(tent)).x)
            .toBeLessThan(stoveBefore.x - 5);

        // the rows of the list stay where they are
        await editor.getByRole('button', { name: 'Numbered list' }).click();
        const row = await middleOf(tent);
        await drag(tent, { x: row.x + 10, y: row.y - 60 });
        await expectAt(tent, row);

        // a tap still hides a label
        await editor.getByRole('tab', { name: 'Original' }).click();
        await tent.click();
        await expect(tent).toHaveCount(0);
        await editor
            .getByRole('button', { name: 'Show the label of Drag Tent' })
            .click();
        await expect(tent).toBeVisible();

        // so does a tap on its dot or number: the nearest one
        const markers = editor.getByTestId('share-marker');
        const showTent = editor.getByRole('button', {
            name: 'Show the label of Drag Tent',
        });
        for (const layout of ['Lines', 'Numbered list']) {
            await editor.getByRole('tab', { name: 'Post' }).click();
            await editor.getByRole('button', { name: layout }).click();
            await expect(markers).toHaveCount(2);
            const { x, y } = await middleOf(markers.first());
            await page.mouse.click(x, y);
            await expect(tent).toHaveCount(0);
            await expect(stove).toBeVisible();
            await page.mouse.click(x, y);
            await expect(showTent).toHaveCount(0);
            await expect(tent).toBeVisible();
        }

        // opened again, it starts over
        await editor
            .getByRole('button', { name: 'Close', exact: true })
            .click();
        await expect(editor).toHaveCount(0);
        await lightbox.getByRole('button', { name: 'Share as Image' }).click();
        await expect(shareButton).toBeEnabled();
        await expectAt(tent, automatic);
        await expectAt(stove, stoveBefore);

        // a reload stays on the same screen
        await page.reload();
        await expect(shareButton).toBeEnabled();
        await editor
            .getByRole('button', { name: 'Close', exact: true })
            .click();
        await expect(editor).toHaveCount(0);
        await page.reload();
        await expect(getLabel(page, 'Drag Tent')).toBeVisible();
        await expect(editor).toHaveCount(0);
        await waitForOnlyLightbox(page);
        await page.keyboard.press('Escape');
        await expect(lightbox).toHaveCount(0);
        await page.reload();
        await expect(getThumbnails(page)).toHaveCount(1);
        await expect(lightbox).toHaveCount(0);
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
        await expect(getCard(page)).toContainText('Photo Tent');

        // 3. tag another gear, which is added to the trip as well
        await clickPhoto(page, 0.7, 0.6);
        await getOpenDialog(page).getByText('Photo Jacket').click();
        await getOpenDialog(page)
            .getByRole('button', { name: 'Worn Gears' })
            .click();
        await expect(getCard(page)).toContainText('Photo Jacket');
        await expect(page.locator('.status-chip')).toContainText(
            'added to the trip',
        );

        // only the card of the selected tag can remove it
        await expect(
            lightbox.getByRole('button', { name: /Remove the tag/ }),
        ).toHaveCount(1);

        // next to the place, ready to type. Clicking elsewhere moves it there.
        await clickPhoto(page, 0.1, 0.1);
        const picker = page.getByRole('dialog', { name: 'Select a Gear' });
        await expect(picker.getByPlaceholder('Search')).toBeFocused();
        const getGap = async () => {
            const place = (await getSlide(page)
                .locator('[data-photo-tag-pending]')
                .boundingBox())!;
            const pickerBox = (await picker.boundingBox())!;
            return pickerBox.x - (place.x + place.width);
        };
        await expect.poll(getGap).toBeGreaterThan(0);
        expect(await getGap()).toBeLessThan(40);
        const photoBox = await getPhotoBox(page);
        await page.mouse.click(
            photoBox.x + photoBox.width * 0.1,
            photoBox.y + photoBox.height * 0.9,
        );
        await expect(picker).toHaveCount(1);
        await expect(picker.getByPlaceholder('Search')).toBeFocused();
        await expect
            .poll(async () => {
                const { y, height } = (await picker.boundingBox())!;
                return y + height;
            })
            .toBeGreaterThan(photoBox.y + photoBox.height * 0.8);
        // accents don't matter
        await page.keyboard.type('PHÖTO');
        // only once per photo
        const taggedItem = picker.getByRole('button', { name: 'Photo Tent' });
        await expect(taggedItem).toContainText('Tagged');
        await expect(taggedItem).toBeDisabled();
        await page.keyboard.press('Escape');

        // also with only the keyboard: in the middle, to be moved from there
        await waitForOnlyLightbox(page);
        await getSlide(page).getByRole('button', { name: 'Tag Gears' }).focus();
        await page.keyboard.press('Enter');
        await expect(picker).toBeVisible();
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
        // its card is shown now, next to it and inside of the photo
        const card = getCard(page);
        await expect(card).toContainText('Photo Tent');
        const cardBox = (await card.boundingBox())!;
        expect(cardBox.x).toBeGreaterThanOrEqual(box.x);
        expect(cardBox.x + cardBox.width).toBeLessThanOrEqual(
            box.x + box.width,
        );
        await card.getByRole('button', { name: /Remove the tag/ }).click();
        await expect(label).toHaveCount(0);
        await expect(page.locator('.status-chip')).toContainText('Tag removed');
        await page.getByRole('button', { name: 'Undo' }).click();
        await expect(card).toContainText('Photo Tent');

        await waitForOnlyLightbox(page);

        // 5. Escape leaves the editing, then the photo
        await page.keyboard.press('Escape');
        await expect(
            lightbox.getByRole('button', { name: 'Add Tags' }),
        ).toBeVisible();
        // a tag can be deleted there too
        await label.click();
        await card.getByRole('button', { name: /Remove the tag/ }).click();
        await expect(label).toHaveCount(0);
        await page.getByRole('button', { name: 'Undo' }).click();
        await expect(card).toContainText('Photo Tent');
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
            .getByRole('button', { name: 'Share as Image' })
            .click();
        const editor = page.getByTestId('photo-share-editor');
        await expect(editor.getByTestId('share-image')).toBeEnabled();
        await expect(editor.locator('canvas')).toHaveAttribute(
            'aria-label',
            /Photo Tent 850 g/,
        );
        // the gear and its photo are still open after a reload
        await page.reload();
        await expect(editor.getByTestId('share-image')).toBeEnabled();
        await editor
            .getByRole('button', { name: 'Close', exact: true })
            .click();
        await expect(editor).toHaveCount(0);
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
            getLightbox(visitor).getByRole('button', { name: /Tag/ }),
        ).toHaveCount(0);
        await visitor.reload();
        await expect(getLabel(visitor, 'Photo Tent')).toBeVisible();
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
            await expect(getCard(page)).toContainText(name);
        }

        // 1. not while editing, then for the item under the mouse
        const outline = getSlide(page).locator('.photo-tag__outline');
        await expect(outline).toHaveCount(0);
        await getLightbox(page).getByRole('button', { name: 'Done' }).click();
        const box = await getPhotoBox(page);
        const hover = (x: number, y: number) =>
            page.mouse.move(box.x + box.width * x, box.y + box.height * y);
        await waitForOutline(page, BAG.x - 0.1, BAG.y - 0.15); // far from its dot
        // it can be clicked
        await expect(
            getSlide(page).locator('.photo-tag__dot').first(),
        ).toHaveCSS('cursor', 'pointer');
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

        // 4. on a phone, which shows no outline, only a tap on the dot or label
        // counts: elsewhere on the gear it hides everything, like next to it
        const phoneContext = await browser.newContext({
            ...devices['Pixel 7'],
            locale: 'en-US',
        });
        const phone = await phoneContext.newPage();
        await phone.goto(`/trip-share/${tripId}`);
        await phone.waitForLoadState('networkidle');
        await getThumbnails(phone).first().tap();
        const phoneBox = await getPhotoBox(phone);
        const tapBag = (dx = 0, dy = 0) =>
            phone.touchscreen.tap(
                phoneBox.x + phoneBox.width * (BAG.x + dx),
                phoneBox.y + phoneBox.height * (BAG.y + dy),
            );
        const dots = getSlide(phone).locator('.photo-tag__dot');
        await expect(dots).toHaveCount(2);
        await tapBag(-0.1, -0.15);
        await expect(dots).toHaveCount(0);
        await expect(getCard(phone)).toHaveCount(0);
        await tapBag(-0.1, -0.15);
        await expect(dots).toHaveCount(2);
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

    test('on a phone: select, hide everything, zoom, and tag right after a swipe', async ({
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
        // a keyboard makes the visual viewport smaller, not the page
        await page.addInitScript(() => {
            const viewport = window.visualViewport!;
            const state = window as unknown as {
                setKeyboard: (height: number) => void;
            };
            state.setKeyboard = (height) => {
                Object.defineProperty(viewport, 'height', {
                    configurable: true,
                    get: () => window.innerHeight - height,
                });
                viewport.dispatchEvent(new Event('resize'));
            };
        });
        await signInWithEmulator(page);
        await createGear(page, 'Phone Tent', '850', { isPhone: true });
        await createTrip(page);
        await page
            .getByTestId('trip-photo-input')
            .setInputFiles([
                await createPhotoFile(page, '#2f5d50', [1500, 2000]),
                await createPhotoFile(page, '#27466b', [2000, 1500]),
            ]);
        await expect(getThumbnails(page)).toHaveCount(2, { timeout: 30_000 });
        await getThumbnails(page).first().tap();
        const lightbox = getLightbox(page);
        const tagButton = lightbox.getByRole('button', {
            name: /^(Tag Gears|Add Tags)$/,
        });
        const tapPhoto = async (x: number, y: number) => {
            await waitForOnlyLightbox(page);
            const box = await getPhotoBox(page);
            await page.touchscreen.tap(
                box.x + box.width * x,
                box.y + box.height * y,
            );
        };

        // 1. a new tag doesn't open its card, which has the button to delete it
        await tagButton.tap();
        await tapPhoto(0.3, 0.3);
        const sheet = getOpenDialog(page);
        const setKeyboard = (height: number) =>
            page.evaluate(
                (value) =>
                    (
                        window as unknown as {
                            setKeyboard: (height: number) => void;
                        }
                    ).setKeyboard(value),
                height,
            );
        const getBottom = async () => {
            const { y, height } = (await sheet.boundingBox())!;
            return y + height;
        };
        const screen = page.viewportSize()!.height;
        await expect.poll(getBottom).toBeCloseTo(screen, 0);
        await setKeyboard(320);
        await expect.poll(getBottom).toBeCloseTo(screen - 320, 0);
        expect((await sheet.boundingBox())!.y).toBeGreaterThanOrEqual(0);
        await expect(sheet.getByPlaceholder('Search')).toBeInViewport();
        await setKeyboard(0);
        await expect.poll(getBottom).toBeCloseTo(screen, 0);
        await sheet.getByText('Phone Tent').tap();
        await getOpenDialog(page)
            .getByRole('button', { name: 'Base Gears' })
            .tap();
        const card = lightbox.locator('.photo-tag-card');
        await expect(getSlide(page).locator('.photo-tag__dot')).toHaveCount(1);
        await waitForOnlyLightbox(page);
        await expect(card).toHaveCount(0);
        await tapPhoto(0.3, 0.3);
        await expect(card).toContainText('Phone Tent');
        await expect(
            card.getByRole('button', { name: /Remove the tag/ }),
        ).toBeVisible();
        // a tap next to it only closes the card, the next one adds a tag
        await tapPhoto(0.7, 0.7);
        await expect(card).toHaveCount(0);
        await waitForOnlyLightbox(page);
        await tapPhoto(0.7, 0.7);
        await expect(getOpenDialog(page)).toContainText('Select a Gear to Tag');
        await page.keyboard.press('Escape');
        await waitForOnlyLightbox(page);
        await lightbox.getByRole('button', { name: 'Done' }).tap();
        await expect(card).toHaveCount(0);

        // 2. a tap on the tag shows what it is, next to it hides everything
        await tapPhoto(0.3, 0.3);
        await expect(card).toContainText('Phone Tent');
        await tapPhoto(0.7, 0.7);
        await expect(card).toHaveCount(0);
        await expect(tagButton).toBeVisible();
        await tapPhoto(0.7, 0.7);
        await expect(tagButton).toBeHidden();
        await expect(getLabel(page, 'Phone Tent')).toHaveCount(0);
        await tapPhoto(0.7, 0.7);
        await expect(tagButton).toBeVisible();
        await expect(getLabel(page, 'Phone Tent')).toBeVisible();

        // 3. two fingers zoom, then one moves the photo instead of switching
        const client = await context.newCDPSession(page);
        const touch = (type: string, points: [number, number][]) =>
            client.send('Input.dispatchTouchEvent', {
                type: type as 'touchStart',
                touchPoints: points.map(([x, y], id) => ({ x, y, id })),
            });
        const pinch = async (from: number, to: number) => {
            await touch('touchStart', [
                [200 - from, 400],
                [200 + from, 400],
            ]);
            for (let step = 1; step <= 8; step++) {
                const distance = from + ((to - from) * step) / 8;
                await touch('touchMove', [
                    [200 - distance, 400],
                    [200 + distance, 400],
                ]);
            }
            await touch('touchEnd', []);
        };
        const { width } = await getPhotoBox(page);
        const getZoom = async () => (await getPhotoBox(page)).width / width;
        await pinch(40, 100);
        await expect.poll(getZoom).toBeCloseTo(2.5, 1);
        const { x: left } = await getPhotoBox(page);
        await touch('touchStart', [[300, 500]]);
        for (let step = 1; step <= 5; step++) {
            await touch('touchMove', [[300 - step * 20, 500]]);
        }
        await touch('touchEnd', []);
        await expect
            .poll(async () => (await getPhotoBox(page)).x)
            .toBeLessThan(left - 60);
        await expectPhoto(page, '1 / 2');
        await expect(tagButton).toBeVisible(); // moving is not a tap
        await pinch(120, 20);
        await expect.poll(getZoom).toBe(1);

        // the same in the share editor, where the labels grow as well
        await lightbox.getByRole('button', { name: 'Share as Image' }).tap();
        const editor = page.getByTestId('photo-share-editor');
        await expect(editor.getByTestId('share-image')).toBeEnabled();
        const widthOf = async (target: Locator) =>
            (await target.boundingBox())!.width;
        const shareCard = editor.getByTestId('share-card');
        const shareLabel = editor.getByRole('button', {
            name: 'Hide the label of Phone Tent',
        });
        const cardWidth = await widthOf(shareCard);
        const labelWidth = await widthOf(shareLabel);
        await pinch(40, 100);
        await expect
            .poll(async () => (await widthOf(shareCard)) / cardWidth)
            .toBeCloseTo(2.5, 1);
        expect((await widthOf(shareLabel)) / labelWidth).toBeCloseTo(2.5, 1);
        const cardLeft = (await shareCard.boundingBox())!.x;
        await touch('touchStart', [[300, 600]]);
        for (let step = 1; step <= 5; step++) {
            await touch('touchMove', [[300 - step * 20, 600]]);
        }
        await touch('touchEnd', []);
        await expect
            .poll(async () => (await shareCard.boundingBox())!.x)
            .toBeLessThan(cardLeft - 60);
        await pinch(120, 20);
        await expect.poll(() => widthOf(shareCard)).toBeCloseTo(cardWidth, 0);
        await editor.getByRole('button', { name: 'Close', exact: true }).tap();
        await expect(editor).toHaveCount(0);

        // 4. right after a swipe, the buttons already are for the new photo
        await page.evaluate(async () => {
            const track = document.querySelector('.photo-lightbox__track')!;
            track.scrollTo({ left: track.clientWidth, behavior: 'instant' });
            for (let frame = 0; frame < 2; frame++) {
                await new Promise(requestAnimationFrame);
            }
            document
                .querySelector<HTMLElement>('.photo-lightbox footer button')!
                .click();
        });
        await expect(
            lightbox.getByRole('button', { name: 'Done' }),
        ).toBeVisible();
        await page.waitForTimeout(500); // it scrolled back after a moment
        await expectPhoto(page, '2 / 2');

        // 5. nothing to edit on a photo without tags
        await lightbox.getByRole('button', { name: 'Done' }).tap();
        await expect(tagButton).toHaveText('Tag Gears');
        await context.close();
    });

    test('uploading keeps one row of tiles, and photos can be dragged into another order', async ({
        page,
    }) => {
        test.setTimeout(120_000);
        await signInWithEmulator(page);
        await createTrip(page);
        // slow enough to see the placeholders
        await page.route(/127\.0\.0\.1:9199/, async (route) => {
            await new Promise((resolve) => setTimeout(resolve, 500));
            await route.continue();
        });
        const input = page.getByTestId('trip-photo-input');
        await input.waitFor({ state: 'attached' });
        await input.evaluate((element) => {
            const section = element.parentElement!;
            const state = window as unknown as { maxTiles: number };
            state.maxTiles = 0;
            new MutationObserver(() => {
                const tiles = section.querySelector('.grid')?.children.length;
                state.maxTiles = Math.max(state.maxTiles, tiles ?? 0);
            }).observe(section, { childList: true, subtree: true });
        });
        await input.setInputFiles([
            await createPhotoFile(page, '#2f5d50', [1200, 900]),
            await createPhotoFile(page, '#8a3b2f', [1200, 900]),
            await createPhotoFile(page, '#1b2a49', [1200, 900]),
        ]);
        const thumbnails = getThumbnails(page);
        await expect(thumbnails).toHaveCount(3, { timeout: 40_000 });
        await expect(
            page.getByRole('status', { name: /Uploading/ }),
        ).toHaveCount(0);
        expect(
            await page.evaluate(
                () => (window as unknown as { maxTiles: number }).maxTiles,
            ),
        ).toBe(3);

        const getSources = () =>
            thumbnails
                .locator('img')
                .evaluateAll((images) =>
                    images.map((image) => (image as HTMLImageElement).src),
                );
        const [first, second, third] = await getSources();
        const from = (await thumbnails.first().boundingBox())!;
        const to = (await thumbnails.last().boundingBox())!;
        await page.mouse.move(from.x + 20, from.y + 20);
        await page.mouse.down();
        await page.mouse.move(to.x + 20, to.y + 20, { steps: 10 });
        await page.mouse.up();
        await expect.poll(getSources).toEqual([second, third, first]);
        // a drag does not open the photo, a click still does
        await expect(getLightbox(page)).toHaveCount(0);
        await thumbnails.first().click();
        await expect(getLightbox(page)).toBeVisible();
    });
});
