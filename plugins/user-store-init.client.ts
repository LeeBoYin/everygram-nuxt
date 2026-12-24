export default defineNuxtPlugin((nuxtApp) => {
    nuxtApp.hook('app:beforeMount', () => {
        const userStore = useUserStore();
        const userMetaStore = useUserMetaStore();
        const userGearsStore = useUserGearsStore();
        const userGearCategoriesStore = useUserGearCategoriesStore();
        const userConsumableCategoriesStore =
            useUserConsumableCategoriesStore();
        const userTripsStore = useUserTripsStore();
        const userTripPhotosStore = useUserTripPhotosStore();
        const { user } = storeToRefs(userStore);

        const { errorToast } = useErrorToast();
        const route = useRoute();

        userStore.initialize();
        userStore
            .handleGoogleRedirectResult()
            .then((signedInFromRedirect) => {
                if (signedInFromRedirect && route.path === '/') {
                    navigateTo('/gears', { replace: true });
                }
            })
            .catch((error) => {
                errorToast('Failed to sign in with Google', error);
            });

        watch(
            () => user.value,
            (newUser) => {
                if (newUser) {
                    userMetaStore.initialize();
                    userGearsStore.initialize();
                    userGearCategoriesStore.initialize();
                    userConsumableCategoriesStore.initialize();
                    userTripsStore.initialize();
                } else {
                    userMetaStore.destroy();
                    userGearsStore.destroy();
                    userGearCategoriesStore.destroy();
                    userConsumableCategoriesStore.destroy();
                    userTripsStore.destroy();
                    userTripPhotosStore.destroy();
                }
            },
            { immediate: true },
        );
    });
});
