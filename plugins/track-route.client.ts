export default defineNuxtPlugin(() => {
    const router = useRouter();
    const navigation = useNavigationStore();

    let lastRoute = null;
    router.beforeEach((to, from, next) => {
        // query changes (e.g. the gear panel) stay on the same page
        if (from.name && from.path !== to.path) {
            navigation.setPreviousRoute(from);
        }
        next();
    });
});
