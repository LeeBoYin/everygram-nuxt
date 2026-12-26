// Which events and params are collected, shared with `functions/`: anything
// not listed here is dropped by `recordEvents`, so the backend has to be
// deployed before the app sends a new event.
// This file is copied to `functions/src/shared/`, it can't import anything.

const ANALYTICS_MODULE_LABELS: Record<AnalyticsModule, string> = {
    acquisition: '獲客與帳號',
    gear: '裝備',
    import: '匯入',
    trip: '行程',
    packing: '打包',
    sharing: '分享',
    other: '其他',
};

const ANALYTICS_PLATFORMS: AnalyticsPlatform[] = ['desktop', 'mobile', 'pwa'];

const ANALYTICS_REFERRERS: AnalyticsReferrer[] = [
    'search',
    'social',
    'other',
    'direct',
    'internal',
];

// params only take fixed values: no ids, names, urls or user input
const SIGN_IN_METHODS = ['google'];
const PAGE_NAMES = ['home', 'trip-share'];
const CONTAINER_NAMES = ['hero', 'key-features'];
const LOCALES = ['en', 'zh-tw', 'ja', 'ko'];
// the ids of categories created by users are sent as `custom`
const GEAR_CATEGORY_VALUES = [
    'packs',
    'clothing',
    'shelter',
    'sleeping',
    'electronics',
    'photography',
    'cooking',
    'hydration',
    'tools',
    'accessories',
    'others',
    'custom',
];
const CONSUMABLE_CATEGORY_VALUES = [
    'food',
    'drinks',
    'fuel',
    'cosmetics',
    'sanitary',
    'medical',
    'others',
    'custom',
];
const BOOLEANS = ['true', 'false'];
const IMPORT_SIZES = ['1-10', '11-30', '31+'];
const ARCHIVE_REASONS = [
    'unused',
    'sold',
    'given',
    'trashed',
    'lost',
    'broken',
    'other',
];
const DATE_MODES = ['single', 'multi'];

const ANALYTICS_EVENT_DEFINITIONS = {
    // acquisition and account
    view_landing_page: {
        module: 'acquisition',
        label: '瀏覽首頁',
        isGuestFacing: true,
    },
    view_public_trips_page: {
        module: 'acquisition',
        label: '瀏覽公開行程列表',
        isGuestFacing: true,
    },
    click_cta_button: {
        module: 'acquisition',
        label: '點擊 CTA 按鈕',
        isGuestFacing: true,
        params: { page_name: PAGE_NAMES, container_name: CONTAINER_NAMES },
    },
    click_trip_share_example_button: {
        module: 'acquisition',
        label: '點擊公開行程範例',
        isGuestFacing: true,
    },
    click_sign_in_button: {
        module: 'acquisition',
        label: '點擊登入按鈕',
        isGuestFacing: true,
        params: { sign_in_method: SIGN_IN_METHODS },
    },
    sign_up: {
        module: 'acquisition',
        label: '註冊',
        isOneTime: true,
        params: { sign_in_method: SIGN_IN_METHODS },
    },
    sign_in: {
        module: 'acquisition',
        label: '登入',
        params: { sign_in_method: SIGN_IN_METHODS },
    },
    sign_out: { module: 'acquisition', label: '登出' },
    install_pwa: {
        module: 'acquisition',
        label: '安裝 App（PWA）',
        isOneTime: true,
    },

    // gear
    view_gears_page: { module: 'gear', label: '瀏覽裝備庫' },
    open_gear: {
        module: 'gear',
        label: '打開裝備資料',
        params: { source: ['gears', 'trip', 'archived'] },
    },
    open_create_gear: {
        module: 'gear',
        label: '打開新增裝備',
        params: { source: ['gears', 'trip'], is_first: BOOLEANS },
    },
    create_gear: {
        module: 'gear',
        label: '新增裝備',
        params: { gear_category: GEAR_CATEGORY_VALUES, is_first: BOOLEANS },
    },
    edit_gear: { module: 'gear', label: '編輯裝備' },
    archive_gear: {
        module: 'gear',
        label: '封存裝備',
        params: { archive_reason: ARCHIVE_REASONS },
    },
    delete_gear: { module: 'gear', label: '刪除裝備' },
    view_gear_categories_page: { module: 'gear', label: '瀏覽裝備分類' },
    create_gear_category: {
        module: 'gear',
        label: '新增自訂分類',
        params: { source: ['categories', 'gear-form'] },
    },

    // import
    start_import_gears: { module: 'import', label: '進入 CSV 匯入' },
    download_import_gears_template: {
        module: 'import',
        label: '下載 CSV 範本',
    },
    upload_import_gears_data: { module: 'import', label: '上傳匯入檔案' },
    complete_import_gears: {
        module: 'import',
        label: '完成 CSV 匯入',
        params: { import_size: IMPORT_SIZES },
    },
    start_lighterpack_import: {
        module: 'import',
        label: '開始 LighterPack 匯入',
    },
    convert_lighterpack_gears: {
        module: 'import',
        label: 'LighterPack 轉換成功',
    },
    complete_lighterpack_import: {
        module: 'import',
        label: '完成 LighterPack 匯入',
        params: { import_size: IMPORT_SIZES },
    },

    // trip
    view_trips_page: { module: 'trip', label: '瀏覽行程列表' },
    view_trip_page: { module: 'trip', label: '瀏覽行程' },
    create_trip: {
        module: 'trip',
        label: '建立行程',
        params: { date_mode: DATE_MODES },
    },
    clone_trip: {
        module: 'trip',
        label: '複製行程',
        params: { date_mode: DATE_MODES },
    },
    add_gear_to_trip: {
        module: 'trip',
        label: '行程加入裝備',
        params: { source: ['library', 'new', 'photo'] },
    },
    create_consumable: {
        module: 'trip',
        label: '新增消耗品',
        params: { consumable_category: CONSUMABLE_CATEGORY_VALUES },
    },
    upload_trip_banner_image: { module: 'trip', label: '上傳行程封面' },
    upload_trip_photo: { module: 'trip', label: '上傳行程照片' },
    tag_trip_photo: { module: 'trip', label: '照片標註' },
    open_trip_photo: {
        module: 'trip',
        label: '打開照片大圖',
        params: { source: ['trip', 'trip-share', 'gear'] },
    },

    // packing
    view_trip_packing_page: { module: 'packing', label: '瀏覽打包頁' },
    start_trip_packing: { module: 'packing', label: '開始打包' },
    complete_trip_packing: { module: 'packing', label: '完成打包' },
    reset_trip_packing: { module: 'packing', label: '重設打包清單' },

    // sharing
    publish_trip: { module: 'sharing', label: '公開行程' },
    unpublish_trip: { module: 'sharing', label: '取消公開行程' },
    copy_share_trip_link: { module: 'sharing', label: '複製公開連結' },
    view_trip_share_page: {
        module: 'sharing',
        label: '瀏覽公開行程',
        isGuestFacing: true,
    },

    // other
    change_locale: {
        module: 'other',
        label: '切換語言',
        params: { locale: LOCALES },
    },
    click_feedback_button: { module: 'other', label: '點擊意見回饋' },
} satisfies Record<string, AnalyticsEventDefinition>;

type Definitions = typeof ANALYTICS_EVENT_DEFINITIONS;
export type AnalyticsEventName = keyof Definitions;
export type EventParamKey = {
    [Name in AnalyticsEventName]: Definitions[Name] extends {
        params: infer Params;
    }
        ? keyof Params
        : never;
}[AnalyticsEventName];

// Counted per session, each step after the one before it. Results are kept
// forever by key: change the steps only together with a new key.
const ANALYTICS_FUNNELS: Record<string, AnalyticsFunnelDefinition> = {
    acquisition: {
        label: '獲客',
        isNewVisitorOnly: true,
        steps: [
            {
                events: [
                    'view_landing_page',
                    'view_trip_share_page',
                    'view_public_trips_page',
                ],
            },
            { events: ['click_sign_in_button'] },
            { events: ['sign_up'] },
        ],
    },
    activation: {
        label: '註冊後開始使用',
        steps: [
            { events: ['sign_up'] },
            {
                events: [
                    'create_gear',
                    'create_trip',
                    'complete_import_gears',
                    'complete_lighterpack_import',
                ],
            },
        ],
    },
    first_gear: {
        label: '第一件裝備',
        steps: [
            { events: ['open_create_gear'], params: { is_first: 'true' } },
            { events: ['create_gear'], params: { is_first: 'true' } },
        ],
    },
    csv_import: {
        label: 'CSV 匯入',
        steps: [
            { events: ['start_import_gears'] },
            { events: ['upload_import_gears_data'] },
            { events: ['complete_import_gears'] },
        ],
    },
    lighterpack_import: {
        label: 'LighterPack 匯入',
        steps: [
            { events: ['start_lighterpack_import'] },
            { events: ['convert_lighterpack_gears'] },
            { events: ['complete_lighterpack_import'] },
        ],
    },
    trip_gear: {
        label: '行程加入裝備',
        steps: [{ events: ['create_trip'] }, { events: ['add_gear_to_trip'] }],
    },
    photo_tag: {
        label: '照片標註',
        steps: [
            { events: ['upload_trip_photo'] },
            { events: ['tag_trip_photo'] },
        ],
    },
    packing: {
        label: '打包',
        steps: [
            { events: ['view_trip_packing_page'] },
            { events: ['start_trip_packing'] },
            { events: ['complete_trip_packing'] },
        ],
    },
};

// Core Web Vitals with the limits of Google, then our own two
const PERFORMANCE_METRICS: Record<
    PerformanceMetricName,
    PerformanceMetricDefinition
> = {
    lcp: { label: '主要內容出現（LCP）', good: 2500, poor: 4000, max: 120_000 },
    inp: { label: '操作反應（INP）', good: 200, poor: 500, max: 60_000 },
    cls: { label: '版面位移（CLS）', good: 0.1, poor: 0.25, max: 100 },
    fcp: { label: '第一個畫面（FCP）', good: 1800, poor: 3000, max: 120_000 },
    ttfb: { label: '伺服器回應（TTFB）', good: 800, poor: 1800, max: 120_000 },
    data_ready: {
        label: '看到第一批資料',
        good: 2500,
        poor: 4000,
        max: 120_000,
    },
    save: { label: '儲存花費', good: 1000, poor: 3000, max: 120_000 },
};

// never a path: it has ids
const PERFORMANCE_PAGES = [
    'home',
    'public-trips',
    'trip-share',
    'gears',
    'trips',
    'trip',
    'packing',
    'other',
];

const PERFORMANCE_LOADS: PerformanceLoad[] = ['cold', 'warm', 'in_app'];

export {
    ANALYTICS_EVENT_DEFINITIONS,
    ANALYTICS_FUNNELS,
    ANALYTICS_MODULE_LABELS,
    ANALYTICS_PLATFORMS,
    ANALYTICS_REFERRERS,
    PERFORMANCE_LOADS,
    PERFORMANCE_METRICS,
    PERFORMANCE_PAGES,
};
