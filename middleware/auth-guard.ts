export default defineNuxtRouteMiddleware(async (to, from) => {
    const user = await waitForAuthReady();

    if (!user) {
        return navigateTo('/');
    }
});
