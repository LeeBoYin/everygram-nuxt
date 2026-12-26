import {
    drawShareImage,
    type ShareCard,
    type ShareGeometry,
} from '~/utils/draw-share-image';

const LOGOS = {
    light: '/image/logo-horizontal.svg',
    dark: '/image/logo-horizontal-white.svg',
};

/** Moving with the arrow keys changes the card many times in a row */
const FILE_DELAY = 200;

const loadImage = (src: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        // or the canvas can't be exported
        image.crossOrigin = 'anonymous';
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error(`Failed to load ${src}`));
        image.src = src;
    });

/**
 * The lightbox has loaded the same url without CORS: a browser may answer with
 * that response from its cache, which then can't be used.
 */
const loadPhoto = async (url: string) => {
    try {
        return await loadImage(url);
    } catch {
        const response = await fetch(url, { cache: 'reload' });
        if (!response.ok) throw new Error(`Failed to load the photo`);
        const objectUrl = URL.createObjectURL(await response.blob());
        try {
            return await loadImage(objectUrl);
        } finally {
            URL.revokeObjectURL(objectUrl);
        }
    }
};

/**
 * Draws the card on `canvas` whenever it changes, and keeps the file of it
 * ready: `navigator.share()` has to follow the tap at once. Meanwhile `file` is
 * the previous one, so the button doesn't change with every move of a label.
 */
export default function useShareImage(
    canvas: Readonly<Ref<HTMLCanvasElement | null | undefined>>,
    photoUrl: MaybeRefOrGetter<string>,
    card: MaybeRefOrGetter<ShareCard>,
) {
    const { t } = useI18n();
    const { errorToast } = useErrorToast();

    /** Of the latest settings, or still of the ones before them */
    const file = shallowRef<File>();
    let isOutdated = true;
    const geometry = shallowRef<ShareGeometry>();
    const hasError = ref(false);
    const hasShareFailed = ref(false);
    const assets = shallowRef<{
        photo: HTMLImageElement;
        light: HTMLImageElement;
        dark: HTMLImageElement;
    }>();

    const load = async () => {
        hasError.value = false;
        try {
            const [photo, light, dark] = await Promise.all([
                loadPhoto(toValue(photoUrl)),
                loadImage(LOGOS.light),
                loadImage(LOGOS.dark),
            ]);
            assets.value = { photo, light, dark };
        } catch (error) {
            console.error(error);
            hasError.value = true;
        }
    };

    // only the file of the latest settings counts
    let version = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const createFile = async () => {
        clearTimeout(timer);
        const current = version;
        const blob = await new Promise<Blob | null>((resolve) =>
            canvas.value!.toBlob(resolve, 'image/jpeg', 0.92),
        );
        if (current !== version) return;
        if (!blob) {
            file.value = undefined;
            hasError.value = true;
            return;
        }
        file.value = new File([blob], 'everygram.jpg', { type: 'image/jpeg' });
        isOutdated = false;
    };
    watch(
        [canvas, assets, () => toValue(card)],
        ([element, images, settings]) => {
            isOutdated = true;
            version++;
            clearTimeout(timer);
            if (!element || !images) return;
            try {
                geometry.value = drawShareImage(
                    element,
                    settings,
                    images.photo,
                    images[settings.theme === 'light' ? 'light' : 'dark'],
                );
                // a file for every step of a drag would make it slow
                if (settings.isMoving) return;
                timer = setTimeout(createFile, FILE_DELAY);
            } catch (error) {
                console.error(error);
                file.value = undefined;
                hasError.value = true;
            }
        },
        { flush: 'post' },
    );
    onMounted(load);
    onBeforeUnmount(() => clearTimeout(timer));

    /** Most desktop browsers can't share files */
    const canShare = computed(
        () =>
            !hasShareFailed.value &&
            (!file.value || !!navigator.canShare?.({ files: [file.value] })),
    );

    const download = () => {
        if (!file.value) return;
        const url = URL.createObjectURL(file.value);
        const link = document.createElement('a');
        link.href = url;
        link.download = file.value.name;
        link.click();
        // the download may not have started yet
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
    };
    const share = async () => {
        // tapped right after a change: only takes a moment
        if (isOutdated && canvas.value) await createFile();
        if (!file.value || isOutdated) return;
        if (!canShare.value) return download();
        try {
            // only the file: iOS may fail with a text or url next to it
            await navigator.share({ files: [file.value] });
        } catch (error) {
            if ((error as Error).name === 'AbortError') return;
            hasShareFailed.value = true;
            errorToast(t('ERROR_SHARE_IMAGE'), error);
        }
    };

    return { file, geometry, hasError, canShare, share, retry: load };
}
