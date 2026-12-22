import type { InjectionKey } from 'vue';

const layoutScrollDirection: InjectionKey<
    ReturnType<typeof useScrollDirection>
> = Symbol('layoutScrollDirection');

export function provideLayoutScrollDirection() {
    const direction = useScrollDirection();
    provide(layoutScrollDirection, direction);
    return direction;
}

export function useLayoutScrollDirection() {
    return inject(layoutScrollDirection, useScrollDirection, true);
}

let ignoreScrollUntil = 0;

export function pauseScrollDirectionTracking(durationMs = 350) {
    ignoreScrollUntil = Date.now() + durationMs;
}

export function useScrollDirection(threshold = 12, topOffset = 56) {
    const isScrollingUp = ref(true);
    const isAtTop = ref(true);
    let lastScrollY = 0;

    const onScroll = () => {
        const currentY = window.scrollY;
        isAtTop.value = currentY <= topOffset;

        if (Date.now() < ignoreScrollUntil) {
            isScrollingUp.value = true;
            lastScrollY = currentY;
            return;
        }

        if (currentY <= topOffset) {
            isScrollingUp.value = true;
            lastScrollY = currentY;
            return;
        }

        // Always show nav when scrolled to the very bottom or page is short
        const nearBottom =
            window.innerHeight + currentY >=
            document.documentElement.scrollHeight - 24;
        if (nearBottom) {
            isScrollingUp.value = true;
            lastScrollY = currentY;
            return;
        }

        const delta = currentY - lastScrollY;
        if (Math.abs(delta) < threshold) {
            return;
        }

        isScrollingUp.value = delta < 0;
        lastScrollY = currentY;
    };

    onMounted(() => {
        lastScrollY = window.scrollY;
        isAtTop.value = lastScrollY <= topOffset;
        window.addEventListener('scroll', onScroll, { passive: true });
    });

    onBeforeUnmount(() => {
        window.removeEventListener('scroll', onScroll);
    });

    return {
        isNavVisible: isScrollingUp,
        isAtTop,
    };
}
