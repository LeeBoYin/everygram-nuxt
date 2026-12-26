const REGION = 'asia-northeast1';

/**
 * Calls a Cloud Function with the version of this frontend. If the function no
 * longer supports it nothing was changed, and the update prompt is shown.
 */
export default function useCallable() {
    const { showUpdatePrompt } = useAppUpdate();

    const callFunction = async <T>(
        name: string,
        data: Record<string, unknown>,
    ): Promise<T> => {
        const { getFunctions, httpsCallable } =
            await import('firebase/functions');
        await startAppCheck();
        const callable = httpsCallable<unknown, T>(
            getFunctions(undefined, REGION),
            name,
        );
        try {
            const result = await callable({
                ...data,
                clientVersion: constants.CLIENT_API_VERSION,
            });
            return result.data;
        } catch (error) {
            if (isClientOutdatedError(error)) showUpdatePrompt();
            throw error;
        }
    };

    return { callFunction };
}
