// Which platform and which kind of site a session comes from. Pure, the caller
// reads the DOM. Only these categories leave the browser, never a URL or a
// hostname.

const SEARCH_HOSTNAMES = [
    // google.com, www.google.com.tw, google.co.jp
    /^(www\.)?google(\.com?)?\.[a-z]{2,3}$/,
    /(^|\.)bing\.com$/,
    // search.yahoo.com, tw.search.yahoo.com, search.yahoo.co.jp
    /(^|\.)search\.yahoo(\.com?)?\.[a-z]{2,3}$/,
    /(^|\.)duckduckgo\.com$/,
];
const SOCIAL_HOSTNAMES =
    /(^|\.)(facebook\.com|fb\.me|instagram\.com|threads\.net|threads\.com|x\.com|twitter\.com|t\.co|line\.me|reddit\.com|youtube\.com|youtu\.be|ptt\.cc|dcard\.tw)$/;
// signing in with Google leaves the app and comes back from there
const SIGN_IN_HOSTNAME = 'accounts.google.com';

export const getSessionPlatform = ({
    isStandalone,
    isCoarsePointer,
}: {
    isStandalone: boolean;
    isCoarsePointer: boolean;
}): AnalyticsPlatform => {
    if (isStandalone) return 'pwa';
    return isCoarsePointer ? 'mobile' : 'desktop';
};

export const getSessionReferrer = (
    referrer: string,
    internalHostnames: readonly (string | undefined)[],
): AnalyticsReferrer => {
    let hostname: string;
    try {
        hostname = new URL(referrer).hostname;
    } catch {
        return 'direct'; // no referrer
    }
    // before `search`, or coming back from Google sign-in would count as it
    if (hostname === SIGN_IN_HOSTNAME || internalHostnames.includes(hostname)) {
        return 'internal';
    }
    if (SEARCH_HOSTNAMES.some((pattern) => pattern.test(hostname))) {
        return 'search';
    }
    return SOCIAL_HOSTNAMES.test(hostname) ? 'social' : 'other';
};
