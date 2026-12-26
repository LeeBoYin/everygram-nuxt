import type { RouteLocationNormalized } from 'vue-router';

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
        case 'gear-categories':
        case 'import-gears-from-lighterpack':
        case 'import-gears-from-csv':
        case 'release-notes':
        case 'privacy-locale':
        case 'terms-locale':
            return 2;
        case 'trip-id-packing':
            return 3;
        default:
            return 1;
    }
};

export type NavTransitionDirection = 'push' | 'pop' | null;

/** The page of a gear (`?gear=ID`) covers the page it was opened from. */
const hasGearPage = ({ query }: RouteLocationNormalized) => !!query.gear;

const VT_CLASSES = ['eg-vt-push', 'eg-vt-pop'] as const;

export default defineNuxtPlugin((nuxtApp) => {
    const router = useRouter();
    const navTransition = useState<NavTransitionDirection>(
        'eg-nav-transition',
        () => null,
    );

    const supportsViewTransition =
        typeof document !== 'undefined' &&
        typeof document.startViewTransition === 'function';

    let activeTransition: ViewTransition | undefined;
    let finishTransition: (() => void) | undefined;
    let abortTransition: (() => void) | undefined;
    let hasUAVisualTransition = false;
    let pendingFallbackDirection: NavTransitionDirection = null;
    let fallbackClearTimer: ReturnType<typeof setTimeout> | null = null;
    let safetyTimer: ReturnType<typeof setTimeout> | null = null;

    const clearVtClasses = () => {
        document.documentElement.classList.remove(...VT_CLASSES);
    };

    const resetVtState = () => {
        if (safetyTimer) {
            clearTimeout(safetyTimer);
            safetyTimer = null;
        }
        activeTransition = undefined;
        finishTransition = undefined;
        abortTransition = undefined;
    };

    if (supportsViewTransition) {
        window.addEventListener('popstate', (event) => {
            hasUAVisualTransition = Boolean(
                (event as PopStateEvent & { hasUAVisualTransition?: boolean })
                    .hasUAVisualTransition,
            );
            if (hasUAVisualTransition) {
                activeTransition?.skipTransition();
            }
        });
    }

    const canAnimate = () =>
        window.innerWidth < 1024 &&
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // of the current entry, to tell whether a navigation goes back
    let position: number = window.history.state?.position ?? 0;
    router.afterEach(() => {
        position = window.history.state?.position ?? 0;
    });

    const resolveDirection = (
        toName: string | symbol | null | undefined,
        fromName: string | symbol | null | undefined,
    ): NavTransitionDirection => {
        if (!fromName || !canAnimate()) {
            return null;
        }
        const fromDepth = getRouteDepth(fromName);
        const toDepth = getRouteDepth(toName);
        // back from a sub page, e.g. to another trip of the same depth. A push
        // only changes the history after this.
        if (fromDepth > 1 && window.history.state?.position < position) {
            return 'pop';
        }
        if (toDepth > fromDepth) return 'push';
        if (toDepth < fromDepth) return 'pop';
        // from one sub page to another, e.g. from a gear in a trip to a trip
        if (fromDepth > 1) return 'push';
        return null;
    };

    const isPanelMovedAsPage = usePanelPageTransition();
    let isPanelTransition = false;

    const startTransition = (direction: 'push' | 'pop') => {
        finishTransition?.();
        clearVtClasses();
        document.documentElement.classList.add(
            direction === 'push' ? 'eg-vt-push' : 'eg-vt-pop',
        );

        const finishPromise = new Promise<void>((resolve, reject) => {
            finishTransition = resolve;
            abortTransition = reject;
        });

        let changeRoute!: () => void;
        const ready = new Promise<void>((resolve) => {
            changeRoute = resolve;
        });

        // Safety valve in case a navigation aborts before page:finish
        safetyTimer = setTimeout(() => {
            finishTransition?.();
        }, 1500);

        const currentTransition = document.startViewTransition(() => {
            changeRoute();
            return finishPromise;
        });

        activeTransition = currentTransition;
        currentTransition.ready.catch(() => {});
        currentTransition.updateCallbackDone.catch(() => {});
        currentTransition.finished
            .catch(() => {})
            .finally(() => {
                if (activeTransition === currentTransition) {
                    clearVtClasses();
                    resetVtState();
                }
            });

        return ready;
    };

    const getPanelDirection = (
        to: RouteLocationNormalized,
    ): NavTransitionDirection => {
        if (
            !supportsViewTransition ||
            !canAnimate() ||
            // a finger already moved it
            document.querySelector('.form-panel[data-swiping]')
        ) {
            return null;
        }
        return hasGearPage(to) ? 'push' : 'pop';
    };

    router.beforeResolve(async (to, from) => {
        const uaHandled = hasUAVisualTransition;
        hasUAVisualTransition = false;

        if (
            from.name &&
            to.path === from.path &&
            hasGearPage(to) !== hasGearPage(from)
        ) {
            const direction = uaHandled ? null : getPanelDirection(to);
            isPanelMovedAsPage.value = !!direction;
            isPanelTransition = !!direction;
            return direction ? startTransition(direction) : undefined;
        }

        if (to.matched.length === 0 || to.path === from.path || uaHandled) {
            pendingFallbackDirection = null;
            return;
        }

        const direction = resolveDirection(to.name, from.name);
        if (!direction) {
            pendingFallbackDirection = null;
            return;
        }

        if (!supportsViewTransition) {
            pendingFallbackDirection = direction;
            return;
        }

        return startTransition(direction);
    });

    router.afterEach(async (to, _from, failure) => {
        if (!isPanelTransition) return;
        isPanelTransition = false;
        // no `page:finish` for it: wait until the panel is there, or gone.
        // Animation frames don't run while the browser holds the screen.
        for (let i = 0; i < 20 && !failure; i++) {
            await new Promise((resolve) => setTimeout(resolve, 10));
            const isOpen = !!document.querySelector(
                '.form-panel[data-state="open"]',
            );
            if (isOpen === hasGearPage(to)) break;
        }
        finishTransition?.();
    });

    const abortActiveTransition = () => {
        abortTransition?.();
        clearVtClasses();
        resetVtState();
    };

    router.onError(abortActiveTransition);
    nuxtApp.hook('app:error', abortActiveTransition);
    nuxtApp.hook('vue:error', abortActiveTransition);

    nuxtApp.hook('page:finish', () => {
        if (finishTransition) {
            finishTransition();
            finishTransition = undefined;
            abortTransition = undefined;
            return;
        }

        if (!pendingFallbackDirection) {
            return;
        }
        const direction = pendingFallbackDirection;
        pendingFallbackDirection = null;
        if (fallbackClearTimer) {
            clearTimeout(fallbackClearTimer);
        }
        navTransition.value = null;
        requestAnimationFrame(() => {
            navTransition.value = direction;
            fallbackClearTimer = setTimeout(() => {
                navTransition.value = null;
                fallbackClearTimer = null;
            }, 400);
        });
    });
});
