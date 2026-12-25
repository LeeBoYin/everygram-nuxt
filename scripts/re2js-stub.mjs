// Takes the place of `re2js` in the browser, see `nuxt.config.ts`. Firestore
// only uses it for regular expressions in pipeline queries, which the app has
// none of.
export const RE2JS = {
    compile() {
        throw new Error('re2js is left out of the build');
    },
};
