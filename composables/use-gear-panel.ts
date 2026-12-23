import { omit as _omit } from 'lodash-es';

const PANEL_QUERY_KEYS = ['gear', 'category', 'section'];
const CREATE_VALUE = 'new';

/**
 * Which gear the panel shows, kept in the query of the current page
 * (`/gears?gear=new&category=packs`): it survives a reload, browser back
 * closes it, and the page below is never reloaded.
 */
export default function useGearPanel() {
    const route = useRoute();
    const router = useRouter();
    const { isGearCategory } = useGearCategoryOptions();
    const { isLargeScreen, isTouchDevice } = useDeviceMeta();

    const isCreating = computed(() => route.query.gear === CREATE_VALUE);
    const isOpen = computed(() => isCreating.value);
    const category = computed(() =>
        isGearCategory(route.query.category) ? route.query.category : undefined,
    );
    const section = computed<TripGearType>(() =>
        route.query.section === 'wornGears' ? 'wornGears' : 'gears',
    );

    const getPageLocation = () => ({
        path: route.path,
        query: _omit(route.query, PANEL_QUERY_KEYS),
    });

    const openCreate = (options?: {
        category?: GearCategory;
        section?: TripGearType;
    }) => {
        if (!isLargeScreen.value && isTouchDevice.value) keepKeyboardOpen();
        const { path, query } = getPageLocation();
        const location = {
            path,
            query: { ...query, gear: CREATE_VALUE, ...options },
        };
        // switching inside the panel: one browser back still closes it
        return isOpen.value ? router.replace(location) : router.push(location);
    };

    const close = async () => {
        if (!isOpen.value) return;
        const pageLocation = getPageLocation();
        // go back when the page is the previous entry, so the history doesn't
        // grow. It isn't when the panel was opened from a link.
        if (
            router.options.history.state.back ===
            router.resolve(pageLocation).fullPath
        ) {
            await goBack(router);
        } else {
            await router.replace(pageLocation);
        }
    };

    return { isOpen, isCreating, category, section, openCreate, close };
}
