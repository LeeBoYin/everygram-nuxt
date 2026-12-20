import type { TransitionProps } from 'vue';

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

export default defineNuxtPlugin(() => {
    const router = useRouter();
    const layoutTransition = useState<TransitionProps | false>(
        'eg-layout-transition',
        () => false,
    );
    const pageTransition = useState<TransitionProps | false>(
        'eg-page-transition',
        () => false,
    );

    router.beforeEach((to, from) => {
        if (
            !from.name ||
            window.innerWidth >= 1024 ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
            layoutTransition.value = false;
            pageTransition.value = false;
            return;
        }

        const fromDepth = getRouteDepth(from.name);
        const toDepth = getRouteDepth(to.name);

        if (toDepth > fromDepth) {
            const slide: TransitionProps = {
                name: 'eg-slide-in',
                mode: 'out-in',
            };
            const layoutChanged =
                (from.meta.layout || 'default') !==
                (to.meta.layout || 'default');
            layoutTransition.value = layoutChanged ? slide : false;
            pageTransition.value = layoutChanged ? false : slide;
            to.meta.layoutTransition = layoutChanged ? slide : false;
            to.meta.pageTransition = layoutChanged ? false : slide;
        } else {
            layoutTransition.value = false;
            pageTransition.value = false;
            to.meta.layoutTransition = false;
            to.meta.pageTransition = false;
        }
    });
});
