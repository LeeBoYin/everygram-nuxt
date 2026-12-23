/**
 * Whether the gear on a phone is opened and closed by the page transition, so
 * the panel itself must not slide.
 */
export default function usePanelPageTransition() {
    return useState('eg-panel-page-transition', () => false);
}
