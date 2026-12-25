import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineNuxtModule } from 'nuxt/kit';

// only on public pages; all other images are stored, new ones too
const PUBLIC_PAGE_IMAGES = /^\/image\/(home|doc-page|error|deco|key-feature)-/;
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
            const listFiles = (dir: string) =>
                readdirSync(join(publicDir, dir), {
                    recursive: true,
                    withFileTypes: true,
                })
                    .filter((file) => file.isFile())
                    .map((file) =>
                        join(file.parentPath, file.name)
                            .slice(publicDir.length)
                            .replaceAll('\\', '/'),
                    )
                    .sort();
            const assets = listFiles(buildAssetsDir).filter(
                (path) => !path.endsWith('/latest.json'),
            );
            const images = listFiles('/image').filter(
                (path) => !PUBLIC_PAGE_IMAGES.test(path),
            );
            const config = {
                buildId: nuxt.options.buildId,
                assets,
                images,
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
