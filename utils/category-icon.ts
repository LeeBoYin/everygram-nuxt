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
    more_horiz: 'i-material-symbols-light-more-horiz',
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
