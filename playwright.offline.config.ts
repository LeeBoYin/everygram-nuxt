import { defineConfig, devices } from '@playwright/test';

// The service worker only exists in a production build: `npm run build` first.
const PORT = 3100;

export default defineConfig({
    testDir: './tests/e2e-build',
    outputDir: './test-results/offline',
    retries: process.env.CI ? 1 : 0,
    use: {
        ...devices['Pixel 7'],
        baseURL: `http://127.0.0.1:${PORT}`,
        locale: 'en-US',
    },
    webServer: {
        command: 'node .output/server/index.mjs',
        // nothing is sent to Firebase: nobody signs in
        env: {
            HOST: '127.0.0.1',
            PORT: String(PORT),
            NUXT_PUBLIC_FIREBASE_API_KEY: 'demo-api-key',
            NUXT_PUBLIC_FIREBASE_PROJECT_ID: 'demo-everygram',
            NUXT_PUBLIC_FIREBASE_APP_ID: 'demo-app-id',
            NUXT_PUBLIC_RECAPTCHA_SITE_KEY: 'demo-site-key',
        },
        url: `http://127.0.0.1:${PORT}/sw.js`,
        reuseExistingServer: false,
    },
});
