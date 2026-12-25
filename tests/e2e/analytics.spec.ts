// The usage events of the app, read back from the Firestore emulator.
import { readFile } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';
import {
    AUTH_EMULATOR_URL,
    isEmulatorRunning,
    signInWithEmulator,
} from './emulator';

const BATCHES_URL =
    'http://127.0.0.1:8080/v1/projects/demo-everygram/databases/(default)/documents/analyticsBatches?pageSize=300';

type Event = {
    name: string;
    params: Record<string, string>;
    isMember: boolean;
};

const toStrings = (map: any): Record<string, string> =>
    Object.fromEntries(
        Object.entries(map?.mapValue?.fields ?? {}).map(
            ([key, value]: [string, any]) => [key, value.stringValue],
        ),
    );

/** The stored events of one session, oldest first */
const readEvents = async (sessionId: string): Promise<Event[]> => {
    // `owner` skips the security rules of the emulator
    const response = await fetch(BATCHES_URL, {
        headers: { Authorization: 'Bearer owner' },
    });
    const { documents = [] } = await response.json();
    return documents
        .filter((doc: any) => doc.fields.sessionId.stringValue === sessionId)
        .flatMap((doc: any) =>
            (doc.fields.events.arrayValue.values ?? []).map((value: any) => ({
                at: value.mapValue.fields.at.timestampValue,
                name: value.mapValue.fields.name.stringValue,
                params: toStrings(value.mapValue.fields.params),
                isMember: Boolean(doc.fields.memberKey),
            })),
        )
        .sort((a: any, b: any) => a.at.localeCompare(b.at));
};

const getSessionId = (page: Page): Promise<string> =>
    page.evaluate(
        () =>
            JSON.parse(sessionStorage.getItem('eg_analytics_session')!)
                .id as string,
    );

// as when switching to another tab
const hidePage = (page: Page) =>
    page.evaluate(() => {
        Object.defineProperty(document, 'visibilityState', {
            configurable: true,
            get: () => 'hidden',
        });
        document.dispatchEvent(new Event('visibilitychange'));
        delete (document as any).visibilityState;
    });

const dialog = (page: Page) =>
    page.locator('[role="dialog"][data-state="open"]');

const createGear = async (page: Page, name: string) => {
    await page
        .getByRole('button', { name: /Create Gear/i })
        .first()
        .click();
    for (const [label, value] of [
        ['Name', name],
        ['Weight', '850'],
    ]) {
        await dialog(page)
            .locator('.form-field', { hasText: new RegExp(`^${label}`) })
            .locator('input')
            .first()
            .fill(value!);
    }
    await dialog(page)
        .getByRole('button', { name: /^Save$/ })
        .click();
    await expect(dialog(page)).toBeHidden();
    await expect(page.getByText(name, { exact: true })).toBeVisible();
};

test.describe('Usage events (Firebase Emulators)', () => {
    test.beforeAll(async () => {
        const running = await isEmulatorRunning();
        if (!running) {
            if (process.env.REQUIRE_EMULATOR === 'true') {
                throw new Error(
                    `Firebase Auth emulator not reachable at ${AUTH_EMULATOR_URL}. Run via \`npm run test:e2e\`.`,
                );
            }
            test.skip(
                true,
                'Firebase Emulators not running; use `npm run test:e2e` to execute emulator E2E tests.',
            );
        }
    });

    test('stores the events of creating a gear and a trip, then packing', async ({
        page,
    }) => {
        test.setTimeout(150_000);
        const analyticsRequests: string[] = [];
        page.on('request', (request) => {
            if (/google-analytics|googletagmanager/.test(request.url())) {
                analyticsRequests.push(request.url());
            }
        });
        await signInWithEmulator(page);
        const sessionId = await getSessionId(page);

        await createGear(page, 'Analytics Tent');
        await createGear(page, 'Analytics Stove');

        // the panel counts once, however many gears it shows
        await page.getByText('Analytics Tent', { exact: true }).first().click();
        await expect(page).toHaveURL(/\?gear=/);
        const firstGear = page.url();
        await page
            .getByText('Analytics Stove', { exact: true })
            .first()
            .click();
        await expect(page).not.toHaveURL(firstGear);
        await page.keyboard.press('Escape');
        await expect(page).not.toHaveURL(/\?gear=/);
        // opening by a link counts too
        const pageErrors: string[] = [];
        page.on('pageerror', (err) => pageErrors.push(err.message));
        await page.goto(firstGear);
        await expect(page.locator('[data-value="name"]')).toHaveText(
            'Analytics Tent',
        );
        expect(pageErrors).toEqual([]);
        await page.keyboard.press('Escape');
        await expect(page).not.toHaveURL(/\?gear=/);

        await page.goto('/trips');
        await page
            .getByRole('button', { name: /Create Trip/i })
            .first()
            .click();
        await dialog(page)
            .locator('.form-field', { hasText: /^Name/ })
            .locator('input')
            .first()
            .fill('Analytics Trip');
        await dialog(page)
            .getByRole('button', { name: /^Create$/ })
            .click();
        await expect(dialog(page)).toBeHidden();
        await page.getByText('Analytics Trip').click();
        await expect(page).toHaveURL(/\/trip\/[^/]+$/);
        const tripUrl = page.url();

        await page
            .getByRole('button', { name: /Add From Gears/i })
            .first()
            .click();
        await dialog(page).getByText('Analytics Tent').click();
        await dialog(page).getByText('Analytics Stove').click();
        await dialog(page)
            .getByRole('button', { name: /Add To Trip/i })
            .click();
        await expect(page.locator('[role="dialog"][data-state]')).toHaveCount(
            0,
        );

        // counted once it is saved, a moment after the dialog closed
        await page.waitForTimeout(3000);
        await page.goto(`${tripUrl}/packing`);
        for (const name of ['Analytics Tent', 'Analytics Stove']) {
            const item = page.getByRole('checkbox').filter({ hasText: name });
            await item.click();
            await expect(item).toHaveAttribute('aria-checked', 'true');
        }

        // sent at once, well before the 10 seconds of the queue
        const sent = page.waitForRequest(/recordEvents/, { timeout: 3000 });
        await hidePage(page);
        await sent;

        const names = async () =>
            (await readEvents(sessionId)).map(({ name }) => name);
        await expect
            .poll(names, { timeout: 20_000 })
            .toContain('complete_trip_packing');
        const events = await readEvents(sessionId);
        const find = (name: string) =>
            events.filter((event) => event.name === name);

        expect(find('view_landing_page')).toHaveLength(1);
        expect(find('click_sign_in_button')).toHaveLength(1);
        expect(find('sign_up')[0]?.params).toEqual({
            sign_in_method: 'google',
        });
        expect(find('sign_up')[0]?.isMember).toBe(true);
        expect(find('sign_in')).toHaveLength(0);
        expect(find('open_create_gear').map(({ params }) => params)).toEqual([
            { source: 'gears', is_first: 'true' },
            { source: 'gears', is_first: 'false' },
        ]);
        expect(find('create_gear').map(({ params }) => params)).toEqual([
            { gear_category: expect.any(String), is_first: 'true' },
            { gear_category: expect.any(String), is_first: 'false' },
        ]);
        // once for both gears shown in the panel, once for the link
        expect(find('open_gear').map(({ params }) => params)).toEqual([
            { source: 'gears' },
            { source: 'gears' },
        ]);
        // no dates were given, so no `date_mode`
        expect(find('create_trip').map(({ params }) => params)).toEqual([{}]);
        expect(find('view_trip_page').length).toBeGreaterThan(0);
        // adding two gears at once counts once
        expect(find('add_gear_to_trip').map(({ params }) => params)).toEqual([
            { source: 'library' },
        ]);
        expect(find('view_trip_packing_page')).toHaveLength(1);
        expect(find('start_trip_packing')).toHaveLength(1);
        expect(find('complete_trip_packing')).toHaveLength(1);
        expect(analyticsRequests).toEqual([]);

        // signing out sends what is queued and starts another session
        await page.goto('/gears');
        await page.locator('button[aria-controls="user-menu"]:visible').click();
        await page.getByRole('button', { name: /Sign Out/i }).click();
        await expect.poll(names, { timeout: 10_000 }).toContain('sign_out');
        const signOut = (await readEvents(sessionId)).find(
            ({ name }) => name === 'sign_out',
        );
        expect(signOut?.isMember).toBe(true);
        // the home page is loaded again
        await expect(
            page.getByRole('button', { name: /Sign in with Google/i }).first(),
        ).toBeVisible({ timeout: 15_000 });
        expect(await getSessionId(page)).not.toBe(sessionId);
    });

    test('counts pages, a new category, a CSV import and an install', async ({
        page,
    }) => {
        await signInWithEmulator(page);
        const sessionId = await getSessionId(page);
        await expect(
            page.getByRole('button', { name: /Create Gear/i }).first(),
        ).toBeVisible();

        await page.goto('/gear-categories');
        await page
            .getByRole('button', { name: 'New category' })
            .filter({ visible: true })
            .first()
            .click();
        const name = page.getByRole('textbox').filter({ visible: true }).last();
        await name.fill('Analytics Category');
        await name.press('Enter');
        await expect(
            page.getByText('Analytics Category').first(),
        ).toBeVisible();

        await page.goto('/import-gears-from-csv');
        const downloading = page.waitForEvent('download');
        await page.getByRole('button', { name: /template/i }).click();
        // the template has example rows to import
        await page.locator('input[type="file"]').setInputFiles({
            name: 'gears.csv',
            mimeType: 'text/csv',
            buffer: await readFile(await (await downloading).path()),
        });
        await page.getByRole('button', { name: /^Next$/ }).click();
        await page.getByRole('button', { name: /^Import \d+$/ }).click();
        await expect(page).toHaveURL(/\/gears$/);

        await page.evaluate(() =>
            window.dispatchEvent(new Event('appinstalled')),
        );
        await page.goto('/public-trips');
        await expect(page.locator('h1').first()).toBeVisible();
        await hidePage(page);

        const names = async () =>
            (await readEvents(sessionId)).map((event) => event.name);
        await expect
            .poll(names, { timeout: 20_000 })
            .toContain('view_public_trips_page');
        const events = await readEvents(sessionId);
        const params = (eventName: string) =>
            events
                .filter((event) => event.name === eventName)
                .map((event) => event.params);
        expect(params('view_gear_categories_page')).toHaveLength(1);
        expect(params('create_gear_category')).toEqual([
            { source: 'categories' },
        ]);
        expect(params('start_import_gears')).toHaveLength(1);
        expect(params('download_import_gears_template')).toHaveLength(1);
        expect(params('upload_import_gears_data')).toHaveLength(1);
        expect(params('complete_import_gears')).toEqual([
            { import_size: '11-30' },
        ]);
        expect(params('install_pwa')).toHaveLength(1);
    });

    test('sends nothing with Global Privacy Control', async ({ page }) => {
        await page.addInitScript(() => {
            Object.defineProperty(navigator, 'globalPrivacyControl', {
                get: () => true,
            });
        });
        const requests: string[] = [];
        page.on('request', (request) => {
            if (/recordEvents/.test(request.url())) {
                requests.push(request.url());
            }
        });
        await signInWithEmulator(page);
        await createGear(page, 'Private Tent');
        await hidePage(page);
        // longer than the delay of the queue
        await page.waitForTimeout(12_000);
        expect(requests).toEqual([]);
        expect(
            await page.evaluate(() =>
                sessionStorage.getItem('eg_analytics_session'),
            ),
        ).toBeNull();
    });

    test('keeps working when the events cannot be sent', async ({ page }) => {
        let blocked = 0;
        await page.route(/recordEvents/, (route) => {
            blocked++;
            return route.abort();
        });
        await signInWithEmulator(page);
        const pageErrors: string[] = [];
        page.on('pageerror', (err) => pageErrors.push(err.message));

        await createGear(page, 'Offline Tent');
        await hidePage(page);
        await expect.poll(() => blocked).toBeGreaterThan(0);
        await createGear(page, 'Offline Stove');
        // past the retry
        await page.waitForTimeout(6000);
        await expect(page.locator('[data-slot="title"]')).not.toContainText([
            /error|fail/i,
        ]);
        expect(pageErrors).toEqual([]);
    });
});
