import { isIOS } from '~/utils/is-ios';

const GAP_MS = 50;
const HIDE_CLASS = 'is-swapping-screens';

/**
 * Safari on iOS takes the color behind its bottom bar from the full screen
 * dialog there, and keeps it as long as there is any: a second one with another
 * color gets the bar of the first. So nothing is there for a moment, under a
 * cover which doesn't count because it isn't fixed.
 */
export const swapScreens = async (color: string, show: () => void) => {
    if (!isIOS()) return show();
    const cover = document.createElement('div');
    Object.assign(cover.style, {
        position: 'absolute',
        zIndex: '100',
        insetInline: '0',
        top: `${window.scrollY}px`,
        height: `${window.innerHeight}px`,
        background: color,
    });
    document.body.append(cover);
    const { classList } = document.documentElement;
    classList.add(HIDE_CLASS);
    await new Promise((resolve) => setTimeout(resolve, GAP_MS));
    show();
    await nextTick();
    classList.remove(HIDE_CLASS);
    cover.remove();
};
