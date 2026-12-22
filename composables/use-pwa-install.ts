interface BeforeInstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const deferredPrompt = ref<BeforeInstallPromptEvent | null>(null);
const isStandalone = ref(false);
const isIos = ref(false);
let initialized = false;

export function usePwaInstall() {
    onMounted(() => {
        if (initialized || !import.meta.client) return;
        initialized = true;

        const nav = navigator as Navigator & { standalone?: boolean };
        isStandalone.value =
            window.matchMedia('(display-mode: standalone)').matches ||
            nav.standalone === true;

        const ua = navigator.userAgent;
        isIos.value =
            /iPad|iPhone|iPod/.test(ua) ||
            (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            deferredPrompt.value = e as BeforeInstallPromptEvent;
        });

        window.addEventListener('appinstalled', () => {
            deferredPrompt.value = null;
            isStandalone.value = true;
        });
    });

    const canInstall = computed(() => !isStandalone.value);
    const hasNativePrompt = computed(() => !!deferredPrompt.value);

    const triggerNativeInstall = async (): Promise<boolean> => {
        if (!deferredPrompt.value) return false;
        await deferredPrompt.value.prompt();
        const choice = await deferredPrompt.value.userChoice;
        deferredPrompt.value = null;
        return choice.outcome === 'accepted';
    };

    return {
        isStandalone,
        isIos,
        canInstall,
        hasNativePrompt,
        triggerNativeInstall,
    };
}
