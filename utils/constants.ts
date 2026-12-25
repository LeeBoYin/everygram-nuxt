import {
    GEAR_CATEGORIES,
    GEAR_CATEGORY_KEYS,
} from './constants/gear-categories';
import {
    CONSUMABLE_CATEGORIES,
    CONSUMABLE_CATEGORY_KEYS,
} from './constants/consumable-categories';
import {
    GEAR_BRANDS,
    GEAR_BRAND_KEYS,
    normalizeBrandForMatch,
    resolveGearBrandKey,
    resolveGearBrand,
    getGearBrandSearchTerms,
} from './constants/gear-brands';
import { ANALYTICS_EVENTS } from './constants/analytics-events';

const ROLES = {
    OWNER: 'owner',
};

const COLORS = {
    CONSUMABLES_WEIGHT: 'var(--weight-consumables-color)',
    EMPTY_WEIGHT: 'var(--weight-empty-color)',
};

const EMPTY_GEAR_DATA: Omit<Gear, 'id'> = {
    name: '',
    role: {},
    weight: 0,
    category: 'others',
};

const EMPTY_TRIP_DATA: Omit<Trip, 'id'> = {
    title: '',
    description: '',
    role: {},
    gears: {},
    wornGears: {},
    consumables: {},
};

const LOCALES: Locale[] = ['en', 'zh-tw', 'ja', 'ko'];

const LIMIT = {
    minWeight: 0,
    maxWeight: 100000,
    minNameLength: 1,
    maxNameLength: 100,
    maxTripDescriptionLength: 2000,
    importLimit: 200,
    // gear
    maxPrice: 1000000000000, // also in firestore.rules
    maxGearDescriptionLength: 200,
    maxGearArchiveNoteLength: 50,
    maxPurchasedFromLength: 100,
    maxProductUrlLength: 2048,
    // square
    gearPhotoWidth: 1280,
    gearPhotoHeight: 1280,
    // 16:9
    tripBannerImageWidth: 1600,
    tripBannerImageHeight: 900,
    // limits also in firestore.rules
    maxTripPhotos: 3,
    maxTagsPerPhoto: 20,
    tripPhotoMaxSide: 1600,
    tripPhotoThumbnailMinSide: 480,
    jpgQuality: 0.7,
    minQuantity: 1,
    maxQuantity: 100,
    maxFractionDigits: 1,
    avatarPhotoWidth: 512,
    avatarPhotoHeight: 512,
};

const STORAGE_PATH = {
    GEAR: 'gear',
    TRIP: 'trip',
    USER: 'user',
};

const TRIP_DATE_MODE: Record<TripDateMode, TripDateMode> = {
    single: 'single',
    multi: 'multi',
};

const GEAR_ARCHIVE_REASONS: Record<string, GearArchiveReason> = {
    UNUSED: 'unused',
    SOLD: 'sold',
    GIVEN: 'given',
    TRASHED: 'trashed',
    LOST: 'lost',
    BROKEN: 'broken',
    OTHER: 'other',
};

const DEFAULT_TRIP_BANNER_IMAGE_PATH =
    '/image/illustration/illu-mountains-light.svg';
const DEFAULT_TRIP_BANNER_IMAGE_DARK_PATH =
    '/image/illustration/illu-mountains-dark.svg';
const SITE_DOMAIN = 'https://everygram.app';
// Sent with callables (`useCallable`). Raise it when the frontend starts to
// depend on a change of a function, then the function can refuse older ones.
const CLIENT_API_VERSION = 1;

const BREAK_POINTS = {
    sm: 640,
    md: 768,
    lg: 1024,
    xl: 1280,
};

const PUBLIC_TRIPS_PAGE_SIZE = 24;

const CURRENCIES: Record<CurrencyCode, Currency> = {
    TWD: { code: 'TWD', label: 'NT$', fraction: 0 },
    JPY: { code: 'JPY', label: '¥', fraction: 0 },
    USD: { code: 'USD', label: '$', fraction: 2 },
    CNY: { code: 'CNY', label: '¥', fraction: 2 },
    EUR: { code: 'EUR', label: '€', fraction: 2 },
    HKD: { code: 'HKD', label: 'HK$', fraction: 2 },
    KRW: { code: 'KRW', label: '₩', fraction: 0 },
    GBP: { code: 'GBP', label: '£', fraction: 2 },
    AUD: { code: 'AUD', label: 'A$', fraction: 2 },
    CAD: { code: 'CAD', label: 'C$', fraction: 2 },
    SGD: { code: 'SGD', label: 'S$', fraction: 2 },
    NZD: { code: 'NZD', label: 'NZ$', fraction: 2 },
    SEK: { code: 'SEK', label: 'kr', fraction: 2 },
    CHF: { code: 'CHF', label: 'CHF', fraction: 2 },
    THB: { code: 'THB', label: '฿', fraction: 2 },
    IDR: { code: 'IDR', label: 'Rp', fraction: 0 },
    MYR: { code: 'MYR', label: 'RM', fraction: 2 },
    PHP: { code: 'PHP', label: '₱', fraction: 2 },
    VND: { code: 'VND', label: '₫', fraction: 0 },
};

const CURRENCY_CODES = Object.keys(CURRENCIES) as CurrencyCode[];
const DEFAULT_CURRENCY_CODE: CurrencyCode = 'TWD';

const DATE_FORMAT = 'yy-mm-dd';
const DATE_PLACEHOLDER = 'yyyy-mm-dd';

const TOAST_TTL = 3000; // 3 seconds
const TOAST_TTL_ERROR = 5000; // 5 seconds

export default {
    ROLES,
    COLORS,
    GEAR_CATEGORIES,
    GEAR_CATEGORY_KEYS,
    CONSUMABLE_CATEGORIES,
    CONSUMABLE_CATEGORY_KEYS,
    GEAR_BRANDS,
    GEAR_BRAND_KEYS,
    normalizeBrandForMatch,
    resolveGearBrandKey,
    resolveGearBrand,
    getGearBrandSearchTerms,
    EMPTY_GEAR_DATA,
    EMPTY_TRIP_DATA,
    LOCALES,
    LIMIT,
    TRIP_DATE_MODE,
    GEAR_ARCHIVE_REASONS,
    DEFAULT_TRIP_BANNER_IMAGE_PATH,
    DEFAULT_TRIP_BANNER_IMAGE_DARK_PATH,
    SITE_DOMAIN,
    CLIENT_API_VERSION,
    ANALYTICS_EVENTS,
    STORAGE_PATH,
    BREAK_POINTS,
    PUBLIC_TRIPS_PAGE_SIZE,
    CURRENCIES,
    CURRENCY_CODES,
    DEFAULT_CURRENCY_CODE,
    DATE_FORMAT,
    DATE_PLACEHOLDER,
    TOAST_TTL,
    TOAST_TTL_ERROR,
};
