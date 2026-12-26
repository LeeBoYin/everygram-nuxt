import startupFiles from '#startup-files';

// Runs in the page before anything else, so it can't use other code.
const preload = (
    { scripts, signedInScripts }: Record<string, string[]>,
    texts: Record<string, string>,
) => {
    // not before the styles are there: that would delay the first paint
    requestAnimationFrame(() => {
        const add = (href: string, isText?: boolean) => {
            const link = document.createElement('link');
            link.rel = isText ? 'preload' : 'modulepreload';
            if (isText) {
                link.as = 'fetch';
                link.fetchPriority = 'high'; // small, and everything waits for it
            }
            link.crossOrigin = '';
            link.href = href;
            document.head.append(link);
        };
        try {
            scripts!.forEach((href) => add(href));
            // see `utils/local-data.ts`
            if (localStorage.getItem('everygram_local_data_owner')) {
                signedInScripts!.forEach((href) => add(href));
            }
        } catch {
            // blocked storage
        }
        // the same choice as Nuxt I18n; a wrong guess only costs one small file
        const saved = /(?:^|; )i18n_redirected=([^;]+)/.exec(
            document.cookie,
        )?.[1];
        const locales = Object.keys(texts);
        const locale = [saved ?? '', ...navigator.languages]
            .map((language) => language.toLowerCase())
            .map(
                (language) =>
                    locales.find((code) => code === language) ??
                    locales.find(
                        (code) => code.split('-')[0] === language.split('-')[0],
                    ),
            )
            .find(Boolean);
        add(texts[locale ?? locales[0]!]!, true);
    });
};

/**
 * Lets the browser download what the app needs right after it has started
 * together with the app itself.
 */
export default defineNitroPlugin((nitroApp) => {
    const { always, clientOnly, signedIn } = startupFiles;
    if (!always.length) return; // development

    // Nuxt I18n puts them here
    const texts = Object.fromEntries(
        Object.entries(__I18N_LOCALE_HASHES__).map(([locale, hash]) => [
            locale,
            `/_i18n/${hash}/${locale}/messages.json`,
        ]),
    );
    nitroApp.hooks.hook('render:html', (html, { event }) => {
        const isClientOnly = getRouteRules(event).ssr === false;
        const files = {
            scripts: [...always, ...(isClientOnly ? clientOnly : [])],
            signedInScripts: signedIn,
        };
        const script = `<script>(${preload})(${JSON.stringify(files)},${JSON.stringify(texts)})</script>`;
        // Not before the import map: browsers may ignore one that comes after
        // the first module, and the app would not start.
        html.head = html.head.map((part) =>
            part.replace(
                /<script type="importmap">.*?<\/script>/s,
                (importMap) => importMap + script,
            ),
        );
    });
});
