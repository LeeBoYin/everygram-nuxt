const FIRST_NUM = 10; // fills the screen of a phone
const STEP_NUM = 6;

/**
 * How many items of a long list to render. A few at a time when the list is
 * first shown, so the page reacts to taps in between; all of them after that.
 */
export default function useGradualRendering(getTotal: () => number) {
    const renderedNum = ref(FIRST_NUM);
    let timer: ReturnType<typeof setTimeout> | undefined;
    let frame = 0;

    const renderMore = () => {
        if (renderedNum.value >= getTotal()) {
            renderedNum.value = Infinity;
            return;
        }
        renderedNum.value += STEP_NUM;
        schedule();
    };
    // after the frame is painted
    const schedule = () => {
        frame = requestAnimationFrame(() => {
            timer = setTimeout(renderMore);
        });
    };
    onMounted(schedule);
    onBeforeUnmount(() => {
        cancelAnimationFrame(frame);
        clearTimeout(timer);
    });

    return renderedNum;
}
