import { getAuth, onAuthStateChanged } from 'firebase/auth';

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
        const pendingEditsStore = usePendingEditsStore();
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
                    pendingEditsStore.initialize();
                } else {
                    userMetaStore.destroy();
                    userGearsStore.destroy();
                    userGearCategoriesStore.destroy();
                    userConsumableCategoriesStore.destroy();
                    userTripsStore.destroy();
                    userTripPhotosStore.destroy();
                    pendingEditsStore.destroy();
                }
            },
            { immediate: true },
        );

        // Not from the watcher above: `user` is also null while the session is
        // being restored
        onAuthStateChanged(getAuth(), (authUser) => {
            if (!claimLocalData(authUser?.uid ?? null)) return;
            if (userStore.isSigningOut) window.location.replace('/');
            else window.location.reload(); // signed out in another tab
        });
    });
});
