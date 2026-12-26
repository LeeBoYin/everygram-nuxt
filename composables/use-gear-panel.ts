import { omit as _omit } from 'lodash-es';
import type { LocationQueryRaw } from 'vue-router';

const PANEL_QUERY_KEYS = ['gear'];

type CreateOptions = { category?: GearCategory; section?: TripGearType };
// not in the URL: what was typed would be gone after a reload anyway
const createOptions = shallowRef<CreateOptions>();

// not in the URL: a reload while editing shows the gear again
const editRequestId = ref<string>();

/**
 * Which gear the panel shows, kept in the query of the current page
 * (`/gears?gear=ID`): it survives a reload, browser back closes it, and the
 * page below is never reloaded. Creating a gear opens on top of the page.
 */
export default function useGearPanel() {
    const route = useRoute();
    const router = useRouter();
    const userGearsStore = useUserGearsStore();
    const { isLargeScreen, isTouchDevice } = useDeviceMeta();

    const isCreating = computed(() => !!createOptions.value);
    const gearId = computed(() => {
        const { gear } = route.query;
        return typeof gear === 'string' && gear ? gear : undefined;
    });

    const getPageLocation = () => ({
        path: route.path,
        query: _omit(route.query, PANEL_QUERY_KEYS),
    });

    // switching inside the panel: one browser back still closes it
    const open = (location: { path: string; query: LocationQueryRaw }) =>
        gearId.value ? router.replace(location) : router.push(location);

    /** Close an open gear first, as it has its own URL. */
    const openCreate = (options: CreateOptions = {}) => {
        if (!isLargeScreen.value && isTouchDevice.value) keepKeyboardOpen();
        createOptions.value = options;
        analyticsUtils.log(constants.ANALYTICS_EVENTS.OPEN_CREATE_GEAR, {
            source: options.section ? 'trip' : 'gears',
            // unknown until the gears are loaded
            ...(!userGearsStore.isFetchingGears && {
                is_first: String(isFirstLibraryGear(userGearsStore.gears)),
            }),
        });
    };
    const closeCreate = () => {
        createOptions.value = undefined;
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
        if (!gearId.value) return;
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
        isCreating,
        createOptions: readonly(createOptions),
        gearId,
        editRequestId,
        openCreate,
        closeCreate,
        openGear,
        toggleGear,
        close,
    };
}
