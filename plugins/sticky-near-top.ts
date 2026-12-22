/**
 * `v-sticky-near-top`: put on elements that are `position: sticky` at the top.
 *
 * iOS 26+ Safari hit-tests the middle of the viewport's bottom edge for wide
 * fixed/sticky elements. A sticky section header that is merely scrolling past
 * that edge is mistaken for a bottom bar, so Safari paints a solid block behind
 * its address bar and keeps it for as long as the header stays in the DOM.
 *
 * Headers are therefore kept `position: static` while they are in the lower
 * part of the viewport. Static and not-yet-stuck sticky boxes share the same
 * position, so the switch is invisible.
 *
 * A data attribute is used (styled in eg-custom.scss) instead of a class, so
 * Vue's own class patching never overwrites it. Pass `false` to disable.
 */
const IDLE_ATTRIBUTE = 'data-sticky-idle';

export default defineNuxtPlugin((nuxtApp) => {
    const observers = new WeakMap<HTMLElement, IntersectionObserver>();

    const stop = (el: HTMLElement) => {
        observers.get(el)?.disconnect();
        observers.delete(el);
        el.removeAttribute(IDLE_ATTRIBUTE);
    };

    const start = (el: HTMLElement) => {
        el.setAttribute(IDLE_ATTRIBUTE, '');
        const observer = new IntersectionObserver(
            (entries) => {
                const isNearTop = entries.at(-1)?.isIntersecting ?? true;
                el.toggleAttribute(IDLE_ATTRIBUTE, !isNearTop);
            },
            // upper 60% of the viewport, plus everything scrolled past the top
            { rootMargin: '100000px 0px -40% 0px' },
        );
        observer.observe(el);
        observers.set(el, observer);
    };

    nuxtApp.vueApp.directive<HTMLElement, boolean | undefined>(
        'sticky-near-top',
        {
            mounted(el, { value }) {
                if (value !== false) start(el);
            },
            updated(el, { value, oldValue }) {
                if ((value !== false) === (oldValue !== false)) return;
                if (value !== false) start(el);
                else stop(el);
            },
            beforeUnmount: stop,
            // start idle in SSR HTML too: Safari would otherwise record a header
            // scrolled past the edge before hydration, and keep the block after
            getSSRProps: ({ value }) =>
                value === false ? {} : { [IDLE_ATTRIBUTE]: '' },
        },
    );
});
