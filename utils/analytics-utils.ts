// Sends the usage events to `recordEvents`. Collecting them must never get in
// the user's way: nothing here throws, is awaited by the caller or shows.
import { getApp } from 'firebase/app';
import { getAuth, onIdTokenChanged, type User } from 'firebase/auth';
import {
    BATCH_MAX_EVENTS,
    createEventQueue,
    sendBatch,
    toRequestBody,
    touchSession,
    type AnalyticsSession,
    type PendingBatch,
    type SendTokens,
} from './analytics-queue.ts';
import { getSessionPlatform, getSessionReferrer } from './analytics-session.ts';
import { startAppCheck } from './app-check.ts';
import { isStandaloneDisplay, waitForAuthReady } from './auth-utils.ts';
import type {
    AnalyticsEventName,
    EventParamKey,
} from './constants/analytics-schema.ts';

const SESSION_KEY = 'eg_analytics_session';
const FLUSH_DELAY_MS = 10_000;
// reCAPTCHA may be blocked and never answer
const TOKEN_TIMEOUT_MS = 10_000;

const queue = createEventQueue(() => crypto.randomUUID());
/** The parts of App Check that are used here, it is not loaded at first */
type AppCheckTokens = {
    getToken: (forceRefresh: boolean) => Promise<{ token: string }>;
    onTokenChanged: (listener: (result: { token: string }) => void) => void;
};
let appCheck: AppCheckTokens | undefined;
// kept in memory: a page being hidden has no time to get them
let appCheckToken = '';
let idToken: { uid: string; token: string } | undefined;
// used when `sessionStorage` is not available
let memorySession: AnalyticsSession | null = null;
let flushTimer: ReturnType<typeof setTimeout> | undefined;
let isListening = false;
let appVersion = 'unknown';

const isEnabled = () => {
    if (typeof window === 'undefined') return false;
    const { globalPrivacyControl } = navigator as Navigator & {
        globalPrivacyControl?: boolean;
    };
    if (globalPrivacyControl) return false;
    // `demo-` projects only exist in the emulators. `nuxt dev` against a real
    // project must not add to its statistics
    const { projectId } = getApp().options;
    return !!projectId && (projectId.startsWith('demo-') || !import.meta.dev);
};

const getEndpoint = () => {
    const { projectId } = getApp().options;
    const host = projectId!.startsWith('demo-')
        ? `http://127.0.0.1:5001/${projectId}/asia-northeast1`
        : `https://asia-northeast1-${projectId}.cloudfunctions.net`;
    return `${host}/recordEvents`;
};

const readSession = (): AnalyticsSession | null => {
    try {
        const saved = window.sessionStorage.getItem(SESSION_KEY);
        return saved ? JSON.parse(saved) : memorySession;
    } catch {
        return memorySession;
    }
};

const writeSession = (session: AnalyticsSession) => {
    memorySession = session;
    try {
        window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } catch {
        // kept in memory
    }
};

const createSession = {
    id: () => crypto.randomUUID(),
    platform: () =>
        getSessionPlatform({
            isStandalone: isStandaloneDisplay(),
            isCoarsePointer: window.matchMedia('(pointer: coarse)').matches,
        }),
    referrer: () => {
        const { projectId, authDomain } = getApp().options;
        return getSessionReferrer(document.referrer, [
            window.location.hostname,
            authDomain,
            `${projectId}.firebaseapp.com`,
            'everygram.app',
            'www.everygram.app',
        ]);
    },
};

const withTimeout = <T>(promise: Promise<T>): Promise<T> =>
    Promise.race([
        promise,
        new Promise<never>((_, reject) => {
            setTimeout(() => reject(new Error('Timeout')), TOKEN_TIMEOUT_MS);
        }),
    ]);

const fetchAppCheckToken = async (forceRefresh: boolean) => {
    await startAppCheck();
    if (!appCheck) return '';
    const { token } = await withTimeout(appCheck.getToken(forceRefresh));
    appCheckToken = token;
    return token;
};

/** `null` if the batch can't be sent, without an App Check token */
const getTokens = async (
    user: User | null,
    forceRefresh: boolean,
): Promise<SendTokens | null> => {
    try {
        // called before the first `await`, while `user` is still signed in
        const userToken = user?.getIdToken(forceRefresh);
        const [token, userIdToken] = await Promise.all([
            fetchAppCheckToken(forceRefresh),
            userToken,
        ]);
        if (!token) return null;
        return {
            appCheckToken: token,
            ...(userIdToken && { idToken: userIdToken }),
        };
    } catch {
        return null;
    }
};

const post = async (body: string) => {
    // a string is sent as `text/plain`, which needs no preflight
    const response = await fetch(getEndpoint(), {
        method: 'POST',
        body,
        keepalive: true,
    });
    return response.status;
};

const sendBatches = (
    batches: PendingBatch[],
    user: User | null,
    tokens: SendTokens,
) =>
    Promise.all(
        batches.map((batch) =>
            sendBatch(batch, {
                tokens,
                refreshTokens: () => getTokens(user, true),
                post,
                wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
                now: () => Date.now(),
                appVersion,
            }),
        ),
    );

const clearFlushTimer = () => {
    clearTimeout(flushTimer);
    flushTimer = undefined;
};

const flush = async () => {
    try {
        clearFlushTimer();
        const auth = getAuth();
        // or a signed in user would be counted as a guest at first
        const user = auth.currentUser ?? (await waitForAuthReady());
        const tokens = await getTokens(user, false);
        // signed out meanwhile: `endSession` has taken the events
        if (!tokens || (user && auth.currentUser?.uid !== user.uid)) return;
        await sendBatches(queue.takeBatches(Date.now()), user, tokens);
    } catch {
        // the events are lost, which is fine
    }
};

/** For a page being hidden or closed: no time to wait for anything */
const sendNow = () => {
    try {
        // without a token the events stay, the page may be shown again
        if (!appCheckToken || !queue.size) return;
        clearFlushTimer();
        const user = getAuth().currentUser;
        const userToken =
            user && idToken?.uid === user.uid ? idToken.token : undefined;
        for (const batch of queue.takeBatches(Date.now())) {
            const body = toRequestBody(
                batch,
                Date.now(),
                {
                    appCheckToken,
                    ...(userToken && { idToken: userToken }),
                },
                appVersion,
            );
            if (body) {
                navigator.sendBeacon(getEndpoint(), JSON.stringify(body));
            }
        }
    } catch {
        // the events are lost, which is fine
    }
};

const listenToAppCheck = () => {
    if (!appCheck) return;
    appCheck.onTokenChanged(({ token }) => {
        appCheckToken = token;
    });
    fetchAppCheckToken(false).catch(() => {});
};

const listen = () => {
    if (isListening) return;
    isListening = true;
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') sendNow();
    });
    window.addEventListener('pagehide', sendNow);
    onIdTokenChanged(getAuth(), (user) => {
        user?.getIdToken()
            .then((token) => {
                idToken = { uid: user.uid, token };
            })
            .catch(() => {});
    });
    listenToAppCheck();
};

const log = (
    name: AnalyticsEventName,
    params?: Partial<Record<EventParamKey, string>>,
) => {
    try {
        if (!isEnabled()) return;
        listen();
        const now = Date.now();
        const session = touchSession(readSession(), now, createSession);
        writeSession(session);
        queue.add({ name, params, at: now, session });
        if (queue.size >= BATCH_MAX_EVENTS) flush();
        else flushTimer ??= setTimeout(flush, FLUSH_DELAY_MS);
    } catch {
        // never in the user's way
    }
};

/** A performance number, sent along with the events. See `performance-utils`. */
const logMetric = (metric: PerformanceSample) => {
    try {
        if (!isEnabled()) return;
        listen();
        const now = Date.now();
        // measuring is no activity of the user: doesn't prolong the session
        const session = readSession() ?? touchSession(null, now, createSession);
        queue.add({ name: metric.name, metric, at: now, session });
        if (document.visibilityState === 'hidden') {
            // the last ones come while the page is being hidden, possibly after
            // `sendNow` ran: this sends the ones of the same moment together
            queueMicrotask(sendNow);
        } else if (queue.size >= BATCH_MAX_EVENTS) flush();
        else flushTimer ??= setTimeout(flush, FLUSH_DELAY_MS);
    } catch {
        // never in the user's way
    }
};

const setAppVersion = (version: string) => {
    appVersion = version;
};

/**
 * Call right before signing out: sends what is queued as this user, and starts
 * a new session for whoever uses the tab next.
 */
const endSession = () => {
    try {
        if (!isEnabled()) return;
        clearFlushTimer();
        const user = getAuth().currentUser;
        const batches = queue.takeBatches(Date.now());
        getTokens(user, false)
            .then((tokens) => tokens && sendBatches(batches, user, tokens))
            .catch(() => {});
        writeSession(
            // no session yet: this one counts as renewed, so `internal`
            touchSession(null, Date.now(), {
                ...createSession,
                referrer: () => 'internal',
            }),
        );
    } catch {
        // never in the user's way
    }
};

/** Set once App Check has started, without it nothing is sent. */
const setAppCheck = (instance: AppCheckTokens) => {
    appCheck = instance;
    if (isListening) listenToAppCheck();
};

export default {
    log,
    logMetric,
    setAppVersion,
    endSession,
    setAppCheck,
};
