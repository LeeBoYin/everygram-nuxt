declare module '#startup-files' {
    import type { StartupFiles } from '../modules/startup-files';
    const files: StartupFiles;
    export default files;
}
/** Set by Nuxt I18n in the build */
declare const __I18N_LOCALE_HASHES__: Record<string, string>;
