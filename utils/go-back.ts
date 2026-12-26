import type { Router } from 'vue-router';

/** `router.back()` that resolves once the navigation is done. */
export const goBack = (router: Router) =>
    new Promise<void>((resolve) => {
        const remove = router.afterEach(() => {
            remove();
            resolve();
        });
        router.back();
    });
