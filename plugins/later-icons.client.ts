// Loads the icons which are not in the first file, see `modules/split-icons`.
import { addCollection } from '@iconify/vue';

export default defineNuxtPlugin({
    // together with the texts, which the page waits for as well
    parallel: true,
    async setup(nuxtApp) {
        let loading: Promise<void> | undefined;
        const loadLaterIcons = () => {
            loading ??= import('virtual:later-icons')
                .then(({ default: collections }) => {
                    collections.forEach((collection) =>
                        addCollection(collection),
                    );
                })
                .catch((error) => {
                    // each icon is loaded on its own then
                    loading = undefined;
                    console.warn('Failed to load icons', error);
                });
            return loading;
        };

        if (!nuxtApp.payload.serverRendered) {
            await loadLaterIcons();
            return;
        }
        // the icons of this page came with it
        waitForPageLoad().then(loadLaterIcons);
        useRouter().beforeEach(async (to, from) => {
            if (from.matched.length && to.path !== from.path) {
                await loadLaterIcons();
            }
        });
    },
});
