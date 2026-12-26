const MOVE_KEYS: Record<string, 1 | -1> = {
    ArrowDown: 1,
    ArrowRight: 1,
    ArrowUp: -1,
    ArrowLeft: -1,
};
const FOLLOW_MS = 400;

const findCards = () => [
    ...document.querySelectorAll<HTMLElement>('[data-gear-id]'),
];
const findCard = (id?: string) =>
    findCards().find((card) => card.dataset.gearId === id);

/**
 * The list of gears next to the panel on desktop: the open gear stays in view,
 * and the arrow keys open the previous or next one in the order of the page.
 */
export default function useGearListBrowsing(isActive: () => boolean) {
    const { gearId, openGear } = useGearPanel();
    const { isFetchingGears } = storeToRefs(useUserGearsStore());

    // The list gets other columns while the panel slides in or out, which moves
    // the card that was just clicked: scroll along with it.
    let frame = 0;
    const stopFollowing = () => cancelAnimationFrame(frame);
    const follow = (card: HTMLElement) => {
        stopFollowing();
        const { top } = card.getBoundingClientRect();
        const end = performance.now() + FOLLOW_MS;
        const step = () => {
            const moved = card.getBoundingClientRect().top - top;
            if (Math.abs(moved) >= 1) {
                window.scrollBy({ top: moved, behavior: 'instant' });
            }
            if (performance.now() < end) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
        window.addEventListener('wheel', stopFollowing, {
            once: true,
            passive: true,
        });
    };

    // The keys can be faster than opening a gear: the last one wins
    let targetId: string | undefined;
    let isMoving = false;
    const moveTo = async (id: string) => {
        targetId = id;
        if (isMoving) return;
        isMoving = true;
        try {
            while (targetId && targetId !== gearId.value) {
                const nextId = targetId;
                await openGear({ id: nextId });
                // stopped, to ask about unsaved changes
                if (gearId.value !== nextId) break;
            }
        } finally {
            isMoving = false;
            targetId = undefined;
        }
    };

    watch(gearId, (id, previousId) => {
        const isByKey = isMoving;
        if (!isActive()) return;
        const card = findCard(id ?? previousId);
        if (!card) return;
        if (!id || !previousId) {
            const { top, bottom } = card.getBoundingClientRect();
            if (bottom > 0 && top < window.innerHeight) follow(card);
        } else if (isByKey) {
            card.focus({ preventScroll: true });
            // not smooth: when pressing the key quickly, the scroll that is
            // still going on would move the next card out of view
            card.scrollIntoView({ block: 'nearest', behavior: 'instant' });
        }
    });

    // opened from a link
    watch(
        isFetchingGears,
        async (isFetching) => {
            if (isFetching || !gearId.value || !isActive()) return;
            await nextTick();
            findCard(gearId.value)?.scrollIntoView({ block: 'center' });
        },
        { immediate: true, flush: 'post' },
    );

    const onKeydown = (event: KeyboardEvent) => {
        const delta = MOVE_KEYS[event.key];
        if (!delta || !gearId.value || !isActive()) return;
        if (event.defaultPrevented || isOverlayOpen()) return;
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
            return;
        }
        const target = event.target as HTMLElement;
        if (
            target.closest?.(
                'input, textarea, select, [contenteditable="true"], [role="combobox"], [aria-haspopup]',
            )
        ) {
            return;
        }
        const ids = [
            // a trip can list a gear twice
            ...new Set(findCards().map((card) => card.dataset.gearId!)),
        ];
        const index = ids.indexOf(targetId ?? gearId.value);
        const nextId = index < 0 ? ids[0] : ids[index + delta];
        event.preventDefault();
        if (!nextId) return;
        moveTo(nextId);
    };
    onMounted(() => window.addEventListener('keydown', onKeydown));
    onBeforeUnmount(() => {
        stopFollowing();
        window.removeEventListener('keydown', onKeydown);
    });
}
