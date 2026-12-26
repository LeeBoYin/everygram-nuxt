// Pure, so the unit tests can load it directly.
const PAGE_OF_ROUTE: Record<string, string> = {
    index: 'home',
    'public-trips': 'public-trips',
    'trip-share-id': 'trip-share',
    gears: 'gears',
    trips: 'trips',
    'trip-id': 'trip',
    'trip-id-packing': 'packing',
};

/** The page as the performance numbers name it, never with an id. */
export const toPerformancePage = (routeName: unknown) =>
    PAGE_OF_ROUTE[String(routeName ?? '')] ?? 'other';
