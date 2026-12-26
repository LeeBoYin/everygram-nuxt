import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { addVitePlugin, defineNuxtModule } from 'nuxt/kit';

/**
 * The parts of public pages that change right after the page has started, e.g.
 * once it is known who is signed in. The icons of everything else come with the
 * HTML of the page, or are loaded later.
 */
const STARTUP_FILES = [
    'components/{App,User}*.vue',
    'components/home/*.vue',
    'layouts/{public,doc}-page.vue',
    'app.config.ts',
];
const BUNDLE = 'nuxt-icon-client-bundle';
const LATER_ICONS = 'virtual:later-icons';
const COLLECTIONS = /JSON\.parse\((".*")\)/;

type Collection = { prefix: string; icons: Record<string, unknown> };

/**
 * Nuxt Icon puts all icons of the app into the file that every page loads. This
 * leaves only the ones above there, and moves the others to a file of their own,
 * which `plugins/later-icons.client.ts` loads. In development, all stay there.
 */
export default defineNuxtModule({
    meta: { name: 'split-icons' },
    setup(_, nuxt) {
        const readBundle = () => {
            const key = Object.keys(nuxt.vfs).find((id) => id.includes(BUNDLE));
            const json = nuxt.vfs[key ?? '']?.match(COLLECTIONS)?.[1];
            if (!json) throw new Error('The icons of Nuxt Icon were not found');
            return JSON.parse(JSON.parse(json)) as Collection[];
        };
        const readStartupFiles = () =>
            globSync(STARTUP_FILES, { cwd: nuxt.options.rootDir })
                .map((file) =>
                    readFileSync(join(nuxt.options.rootDir, file), 'utf8'),
                )
                .join('\n');
        const pick = (isStartup: boolean) => {
            const names = new Set(
                readStartupFiles().match(/(?<=\bi-)[a-z0-9-]+/g),
            );
            return readBundle().map((collection) => ({
                ...collection,
                icons: Object.fromEntries(
                    Object.entries(collection.icons).filter(
                        ([name]) =>
                            names.has(`${collection.prefix}-${name}`) ===
                            isStartup,
                    ),
                ),
            }));
        };

        addVitePlugin({
            name: 'split-icons',
            enforce: 'pre',
            resolveId: (id) => (id === LATER_ICONS ? `\0${id}` : undefined),
            load(id) {
                if (id !== `\0${LATER_ICONS}`) return;
                const later =
                    nuxt.options.dev || this.environment.name !== 'client'
                        ? []
                        : pick(false);
                return `export default ${JSON.stringify(later)};`;
            },
            transform(code, id) {
                if (
                    nuxt.options.dev ||
                    this.environment.name !== 'client' ||
                    !id.includes(BUNDLE)
                ) {
                    return;
                }
                const json = JSON.stringify(JSON.stringify(pick(true)));
                return {
                    code: code.replace(
                        COLLECTIONS,
                        () => `JSON.parse(${json})`,
                    ),
                    map: null,
                };
            },
        });

        // Everything the app may load on demand would be downloaded in the
        // background, also by a visitor who only reads one public page. Someone
        // who is signed in gets it from the service worker.
        nuxt.hook('build:manifest', (manifest) => {
            for (const file of Object.values(manifest)) {
                if (file.isEntry) file.dynamicImports = [];
            }
        });
    },
});
