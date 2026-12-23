export const isIOS = () =>
    import.meta.client && /iPhone|iPad|iPod/.test(navigator.userAgent);
