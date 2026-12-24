// Explicit literal map so `@nuxt/icon` `clientBundle.scan` bundles every
// category icon statically into the client JS.
const CATEGORY_ICON_MAP: Record<string, string> = {
    // Gear categories
    atr: 'i-material-symbols-light-atr',
    backpack: 'i-material-symbols-light-backpack-outline',
    apparel: 'i-material-symbols-light-apparel-outline',
    skillet: 'i-material-symbols-light-skillet-outline',
    devices_other: 'i-material-symbols-light-devices-other-outline',
    photo_camera: 'i-material-symbols-light-photo-camera-outline',
    water_bottle: 'i-material-symbols-light-water-bottle-outline',
    camping: 'i-material-symbols-light-camping-outline',
    airline_seat_flat: 'i-material-symbols-light-airline-seat-flat-outline',
    hardware: 'i-material-symbols-light-hardware-outline',
    label_off: 'i-material-symbols-light-label-off-outline-rounded',
    // More icons for gear categories (GEAR_CATEGORY_ICONS)
    hiking: 'i-material-symbols-light-hiking',
    landscape: 'i-material-symbols-light-landscape-outline',
    forest: 'i-material-symbols-light-forest-outline',
    downhill_skiing: 'i-material-symbols-light-downhill-skiing',
    mountain_flag: 'i-material-symbols-light-mountain-flag-outline',
    snowshoeing: 'i-material-symbols-light-snowshoeing',
    ac_unit: 'i-material-symbols-light-ac-unit',
    nordic_walking: 'i-material-symbols-light-nordic-walking',
    signpost: 'i-material-symbols-light-signpost-outline',
    ramen_dining: 'i-material-symbols-light-ramen-dining-outline',
    flatware: 'i-material-symbols-light-flatware',
    nights_stay: 'i-material-symbols-light-nights-stay-outline',
    bug_report: 'i-material-symbols-light-bug-report-outline',
    phishing: 'i-material-symbols-light-phishing',
    directions_bike: 'i-material-symbols-light-directions-bike-outline',
    pets: 'i-material-symbols-light-pets',
    sunny: 'i-material-symbols-light-sunny-outline',
    rainy: 'i-material-symbols-light-rainy-outline',
    umbrella: 'i-material-symbols-light-umbrella-outline',
    flashlight_on: 'i-material-symbols-light-flashlight-on-outline',
    battery_charging_full: 'i-material-symbols-light-battery-charging-full',
    headphones: 'i-material-symbols-light-headphones-outline',
    watch: 'i-material-symbols-light-watch-outline',
    explore: 'i-material-symbols-light-explore-outline',
    map: 'i-material-symbols-light-map-outline',
    coffee: 'i-material-symbols-light-coffee-outline',
    outdoor_grill: 'i-material-symbols-light-outdoor-grill-outline',
    steps: 'i-material-symbols-light-steps-outline',
    checkroom: 'i-material-symbols-light-checkroom',
    key: 'i-material-symbols-light-key-outline',
    luggage: 'i-material-symbols-light-luggage',
    handyman: 'i-material-symbols-light-handyman-outline',
    radio: 'i-material-symbols-light-radio-outline',
    eyeglasses: 'i-material-symbols-light-eyeglasses-outline',
    table_restaurant: 'i-material-symbols-light-table-restaurant-outline',
    soap: 'i-material-symbols-light-soap-outline',
    menu_book: 'i-material-symbols-light-menu-book-outline',
    // Consumable categories
    restaurant: 'i-material-symbols-light-restaurant',
    water_drop: 'i-material-symbols-light-water-drop-outline',
    local_fire_department:
        'i-material-symbols-light-local-fire-department-outline',
    health_and_beauty: 'i-material-symbols-light-health-and-beauty-outline',
    clean_hands: 'i-material-symbols-light-clean-hands-outline',
    medical_services: 'i-material-symbols-light-medical-services-outline',
};

export function getCategoryIconName(icon: string): string {
    return (
        CATEGORY_ICON_MAP[icon] ??
        `i-material-symbols-light-${icon.replace(/_/g, '-')}-outline`
    );
}
