// Returns a link that is safe to open, or undefined if the text isn't one.
// `https://` is added when missing, as people often paste only the domain.
export const normalizeProductUrl = (value: unknown): string | undefined => {
    if (typeof value !== 'string') return undefined;
    const text = value.trim();
    if (!text || /\s/.test(text)) return undefined;

    const hasProtocol = /^[a-z][a-z\d+.-]*:/i.test(text);
    const isDomainWithPort = /^[^/:]+\.[^/:]+:\d+(\/|$)/.test(text);
    const candidate =
        hasProtocol && !isDomainWithPort ? text : `https://${text}`;

    try {
        const url = new URL(candidate);
        if (!['http:', 'https:'].includes(url.protocol)) return undefined;
        if (!url.hostname.includes('.')) return undefined;
        return url.href.length <= 2048 ? url.href : undefined;
    } catch {
        return undefined;
    }
};

/** `www.example.com/shop/tents/123` -> `example.com/...` */
export const shortenProductUrl = (href: string): string => {
    const { host, pathname, search, hash } = new URL(href);
    const hasMore = pathname !== '/' || search || hash;
    return `${host.replace(/^www\./, '')}${hasMore ? '/...' : ''}`;
};
