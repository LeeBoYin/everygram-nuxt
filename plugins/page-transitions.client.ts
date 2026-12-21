const getRouteDepth = (name: string | symbol | null | undefined): number => {
    switch (String(name || '')) {
        case 'index':
            return 0;
        case 'trips':
        case 'gears':
        case 'menu':
            return 1;
        case 'trip-id':
        case 'trip-share-id':
        case 'archived-gears':
        case 'gears-editor':
        case 'import-gears-from-lighterpack':
        case 'release-notes':
        case 'privacy-locale':
            return 2;
        case 'trip-id-packing':
            return 3;
        default:
            return 1;
    }
};

export type NavTransitionDirection = 'push' | 'pop' | null;

export default defineNuxtPlugin((nuxtApp) => {
    const router = useRouter();
    const navTransition = useState<NavTransitionDirection>(
        'eg-nav-transition',
        () => null,
    );
    let pendingDirection: NavTransitionDirection = null;
    let clearTimer: ReturnType<typeof setTimeout> | null = null;

    router.beforeEach((to, from) => {
        if (
            !from.name ||
            window.innerWidth >= 1024 ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
            pendingDirection = null;
            return;
        }

        const fromDepth = getRouteDepth(from.name);
        const toDepth = getRouteDepth(to.name);
        if (toDepth > fromDepth) {
            pendingDirection = 'push';
        } else if (toDepth < fromDepth) {
            pendingDirection = 'pop';
        } else {
            pendingDirection = null;
        }
    });

    nuxtApp.hook('page:finish', () => {
        if (!pendingDirection) {
            return;
        }
        const direction = pendingDirection;
        pendingDirection = null;
        if (clearTimer) {
            clearTimeout(clearTimer);
        }
        // Retrigger animation cleanly even on consecutive navigations
        navTransition.value = null;
        requestAnimationFrame(() => {
            navTransition.value = direction;
            clearTimer = setTimeout(() => {
                navTransition.value = null;
                clearTimer = null;
            }, 300);
        });
    });
});
