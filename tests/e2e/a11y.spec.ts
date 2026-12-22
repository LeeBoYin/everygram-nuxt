import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const PUBLIC_ROUTES = ['/', '/release-notes', '/privacy/zh-tw'];
const THEMES = ['light', 'dark'] as const;

test.describe('Accessibility (WCAG AA) — Light & Dark', () => {
    for (const theme of THEMES) {
        for (const path of PUBLIC_ROUTES) {
            test(`${path} (${theme} mode) has no serious or critical axe violations`, async ({
                page,
            }) => {
                await page.emulateMedia({ colorScheme: theme });
                await page.addInitScript((mode) => {
                    window.localStorage.setItem('nuxt-color-mode', mode);
                }, theme);

                const response = await page.goto(path);
                expect(response?.status()).toBe(200);
                await expect(page.locator('h1').first()).toBeVisible();

                if (theme === 'dark') {
                    await expect(page.locator('html')).toHaveClass(/dark/);
                } else {
                    await expect(page.locator('html')).not.toHaveClass(/dark/);
                }

                const results = await new AxeBuilder({ page })
                    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
                    .analyze();

                const blocking = results.violations.filter(
                    (v) => v.impact === 'critical' || v.impact === 'serious',
                );

                expect(
                    blocking,
                    blocking
                        .map(
                            (v) =>
                                `[${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} nodes)`,
                        )
                        .join('\n'),
                ).toEqual([]);
            });
        }
    }
});
