import { UAParser } from 'ua-parser-js';

function getBrowserDeviceMeta() {
    return {
        isLargeScreen: window.innerWidth >= constants.BREAK_POINTS.lg,
        isTouchDevice: 'ontouchstart' in window || navigator.maxTouchPoints > 0,
    };
}

function getInitialDeviceMeta() {
    if (import.meta.client) return getBrowserDeviceMeta();

    const userAgent = useRequestHeader('user-agent') ?? '';
    const { type } = new UAParser(userAgent).getDevice();
    const isTouchDevice = type === 'mobile' || type === 'tablet';
    return { isLargeScreen: !isTouchDevice, isTouchDevice };
}

export default function useDeviceMeta() {
    // Nuxt serializes this request's result for the first client render.
    const meta = useState('device-meta', getInitialDeviceMeta);

    if (import.meta.client) {
        const tracking = useState<boolean>('device-meta-tracking');
        if (!tracking.value) {
            tracking.value = true;
            const nuxtApp = useNuxtApp();
            const trackViewport = () => {
                const update = () => {
                    Object.assign(meta.value, getBrowserDeviceMeta());
                };
                update();
                window.addEventListener('resize', update);
                nuxtApp.vueApp.onUnmount(() => {
                    window.removeEventListener('resize', update);
                });
            };

            // A cached SSR response or a narrow desktop can differ from the UA.
            if (nuxtApp.isHydrating) {
                nuxtApp.hooks.hookOnce('app:suspense:resolve', trackViewport);
            } else {
                trackViewport();
            }
        }
    }

    return toRefs(meta.value);
}
