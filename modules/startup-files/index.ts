import { defineNuxtModule } from 'nuxt/kit';

/** The files of the build that `server/plugins/preload-startup-files.ts` uses */
export type StartupFiles = {
    /** Every page */
    always: string[];
    /** Pages which are only made in the browser */
    clientOnly: string[];
    /** Someone who is signed in */
    signedIn: string[];
};

/** Part of the path of their source */
const SOURCES: Record<keyof StartupFiles, string[]> = {
    always: ['tailwindcss/dist/colors'], // Nuxt UI waits for it
    clientOnly: ['virtual:later-icons'],
    signedIn: ['firebase/app-check', 'utils/firestore/sdk'],
};

/**
 * Finds the files that the app loads right after it has started. The browser
 * would only hear of them then, one after another.
 */
export default defineNuxtModule({
    meta: { name: 'startup-files' },
    setup(_, nuxt) {
        const files: StartupFiles = {
            always: [],
            clientOnly: [],
            signedIn: [],
        };
        nuxt.hook('build:manifest', (manifest) => {
            const { baseURL, buildAssetsDir } = nuxt.options.app;
            const toUrl = (file: string) =>
                `${baseURL}/${buildAssetsDir}/${file}`.replace(/\/{2,}/g, '/');
            for (const name of Object.keys(files) as (keyof StartupFiles)[]) {
                files[name] = SOURCES[name].map((source) => {
                    const key = Object.keys(manifest).find((id) =>
                        id.includes(source),
                    );
                    if (!key) throw new Error(`No file of ${source}`);
                    return toUrl(manifest[key]!.file);
                });
            }
        });
        nuxt.hook('nitro:config', (config) => {
            config.virtual ??= {};
            // read after the build of the client; empty in development
            config.virtual['#startup-files'] = () =>
                `export default ${JSON.stringify(files)};`;
        });
    },
});
