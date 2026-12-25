import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineNuxtModule } from 'nuxt/kit';

// images of the pages that work offline
const IMAGES = [
    '/image/birthday-hat.svg',
    '/image/brand-icon.svg',
    '/image/empty-camping.webp',
    '/image/empty-gear-fade.webp',
    '/image/empty-gear.webp',
    '/image/illustration/illu-mountains-dark.svg',
    '/image/illustration/illu-mountains-light.svg',
    '/image/logo-horizontal-white.svg',
    '/image/logo-horizontal.svg',
    '/image/washi-tape.png',
];
// client-only too, but of no use without a connection
const ONLINE_ROUTES = ['/public-trips', '/admin/**'];

const readSource = (name: string) =>
    readFileSync(fileURLToPath(new URL(name, import.meta.url)), 'utf8');

/**
 * Writes `/sw.js`, which lets the app start without a connection. It is made
 * after the build, because it lists the files of the build. There is none in
 * development.
 */
export default defineNuxtModule({
    meta: { name: 'offline-start' },
    setup(_, nuxt) {
        nuxt.hook('nitro:build:public-assets', (nitro) => {
            const { publicDir } = nitro.options.output;
            const target = join(publicDir, 'sw.js');
            if (nuxt.options.runtimeConfig.public.SERVICE_WORKER === 'off') {
                writeFileSync(target, readSource('./worker-off.js'));
                return;
            }

            // the texts are not files: the server answers with them
            const localeHashes: Record<string, string> = JSON.parse(
                String(nitro.options.replace.__I18N_LOCALE_HASHES__ ?? '{}'),
            );
            const texts = Object.entries(localeHashes).map(
                ([locale, hash]) => `/_i18n/${hash}/${locale}/messages.json`,
            );
            if (!texts.length) throw new Error('Texts for offline not found');

            const { buildAssetsDir } = nuxt.options.app;
            const assets = readdirSync(join(publicDir, buildAssetsDir), {
                recursive: true,
                withFileTypes: true,
            })
                .filter((file) => file.isFile() && file.name !== 'latest.json')
                .map((file) =>
                    join(file.parentPath, file.name)
                        .slice(publicDir.length)
                        .replaceAll('\\', '/'),
                )
                .sort();
            const missing = IMAGES.filter(
                (path) => !existsSync(join(publicDir, path)),
            );
            // one missing file would keep the worker from being installed
            if (!assets.length || missing.length) {
                throw new Error(
                    `Files for the offline start not found: ${missing.join(', ') || buildAssetsDir}`,
                );
            }
            const config = {
                buildId: nuxt.options.buildId,
                assets,
                images: IMAGES,
                texts,
                pages: Object.entries(nuxt.options.routeRules ?? {})
                    .filter(
                        ([path, rule]) =>
                            rule?.ssr === false &&
                            !ONLINE_ROUTES.includes(path),
                    )
                    .map(([path]) => path),
            };
            writeFileSync(
                target,
                `const CONFIG = ${JSON.stringify(config)};\n\n${readSource('./worker.js')}`,
            );
        });
    },
});
