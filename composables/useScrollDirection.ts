export function useScrollDirection(threshold = 8, topOffset = 48) {
    const isScrollingUp = ref(true);
    const isAtTop = ref(true);
    let lastScrollY = 0;

    const onScroll = () => {
        const currentY = window.scrollY;
        isAtTop.value = currentY <= topOffset;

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
