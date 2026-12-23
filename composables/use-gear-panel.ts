import { omit as _omit } from 'lodash-es';
import type { LocationQueryRaw } from 'vue-router';

const PANEL_QUERY_KEYS = ['gear', 'category', 'section'];
const CREATE_VALUE = 'new';

// not in the URL: a reload while editing shows the gear again
const editRequestId = ref<string>();

/**
 * Which gear the panel shows, kept in the query of the current page
 * (`/gears?gear=new&category=packs`, `/gears?gear=ID`): it survives a reload,
 * browser back closes it, and the page below is never reloaded.
 */
export default function useGearPanel() {
    const route = useRoute();
    const router = useRouter();
    const { isGearCategory } = useGearCategoryOptions();
    const { isLargeScreen, isTouchDevice } = useDeviceMeta();

    const isCreating = computed(() => route.query.gear === CREATE_VALUE);
    const gearId = computed(() => {
        const { gear } = route.query;
        return typeof gear === 'string' && gear && !isCreating.value
            ? gear
            : undefined;
    });
    const isOpen = computed(() => isCreating.value || !!gearId.value);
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

    // switching inside the panel: one browser back still closes it
    const open = (location: { path: string; query: LocationQueryRaw }) =>
        isOpen.value ? router.replace(location) : router.push(location);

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
        return open(location);
    };

    /** Shows a gear, or goes straight to editing it. */
    const openGear = (gear: Pick<Gear, 'id'>, options?: { edit?: boolean }) => {
        editRequestId.value = options?.edit ? gear.id : undefined;
        if (gearId.value === gear.id) return;
        const { path, query } = getPageLocation();
        return open({ path, query: { ...query, gear: gear.id } });
    };

    /** Opens a gear next to the list, or closes it when it's the open one. */
    const toggleGear = (gear: Pick<Gear, 'id'>) =>
        isLargeScreen.value && gearId.value === gear.id
            ? close()
            : openGear(gear);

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

    return {
        isOpen,
        isCreating,
        gearId,
        editRequestId,
        category,
        section,
        openCreate,
        openGear,
        toggleGear,
        close,
    };
}
