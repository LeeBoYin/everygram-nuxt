export function useScrollDirection(threshold = 8, topOffset = 48) {
    const isScrollingUp = ref(true);
    let lastScrollY = 0;

    const onScroll = () => {
        const currentY = window.scrollY;

        if (currentY <= topOffset) {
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
        window.addEventListener('scroll', onScroll, { passive: true });
    });

    onBeforeUnmount(() => {
        window.removeEventListener('scroll', onScroll);
    });

    return {
        isNavVisible: isScrollingUp,
    };
}
