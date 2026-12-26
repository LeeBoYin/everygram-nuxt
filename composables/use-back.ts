import { goBack as popHistory } from '~/utils/go-back';

/**
 * For back buttons: the previous page of the app when there is one, otherwise
 * (a direct link) the parent page.
 */
export default function useBack(getParent: () => string) {
    const route = useRoute();
    const router = useRouter();

    const getPreviousPage = () => {
        const { back } = router.options.history.state;
        // the same address: what was added to it is gone after a reload
        return typeof back === 'string' && back !== route.fullPath
            ? back
            : undefined;
    };
    const getPath = (location?: string) => location?.split(/[?#]/)[0];
    /** The entry before an open gear panel is the page itself */
    const isPanelEntry = () =>
        !!route.query.gear && getPath(getPreviousPage()) === route.path;

    // not on the server: the button must render the same while hydrating
    const isMounted = ref(false);
    onMounted(() => (isMounted.value = true));
    const previousPath = computed(() => {
        // the history isn't reactive, it changes with the route
        if (!route.fullPath || !isMounted.value) return undefined;
        return isPanelEntry() ? undefined : getPath(getPreviousPage());
    });

    const leave = () =>
        getPreviousPage()
            ? router.back()
            : // replace: the parent's back button must not lead here again
              router.replace(getParent());
    const goBack = async () => {
        if (isPanelEntry()) {
            // close the panel first: it is not a page to stay on
            await popHistory(router);
            // unless unsaved content kept it open
            if (route.query.gear) return;
        }
        await leave();
    };

    return { previousPath, goBack };
}
