// UX only: the data is protected by Firestore rules and Cloud Functions.
// Pages for owners add `requiresOwner: true` to their page meta.
export default defineNuxtRouteMiddleware(async (to) => {
    const user = await waitForAuthReady();

    if (!user) {
        return navigateTo('/');
    }

    let adminRole: unknown;
    try {
        // force refresh to get the latest custom claims
        adminRole = (await user.getIdTokenResult(true)).claims.adminRole;
    } catch (error) {
        console.error(error);
    }

    if (adminRole !== 'owner' && adminRole !== 'admin') {
        return navigateTo('/');
    }
    if (to.meta.requiresOwner && adminRole !== 'owner') {
        return navigateTo('/admin');
    }
    // the pages read from it right away
    await loadFirestore();
});
