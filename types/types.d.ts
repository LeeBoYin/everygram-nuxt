// frontend 與 functions 共用的全域型別（functions/tsconfig.json 有 include 這個檔案）。
// 不要 import 只有其中一邊安裝的套件。
export {};

declare global {
    // 只宣告用得到的欄位，讓 client SDK 與 admin SDK 的 Timestamp 都相容
    type Timestamp = {
        readonly seconds: number;
        readonly nanoseconds: number;
        toDate(): Date;
        toMillis(): number;
    };

    type UserMeta = {
        userId: string;
        locale: Locale | null;
        currency: CurrencyCode | null;
        // the categories in display order, missing until the user changes them.
        // `updated` is the commit time: gears moved by the same transaction have
        // the same `updated` (see functions/src/utils/category-republish.ts)
        gearCategories?: {
            list: GearCategoryConfig[];
            updated: Timestamp;
        };
        // the same for consumables. Moving them leaves `trip.updated` unchanged.
        consumableCategories?: {
            list: ConsumableCategoryConfig[];
            updated: Timestamp;
        };
        // counts are written by functions, missing until the first one
        gearCount?: number;
        archivedGearCount?: number;
        tripCount?: number;
        tripShareCount?: number;
        lastUpdated: Timestamp;
    };

    // custom claim: request.auth.token.adminRole
    type AdminRole = 'owner' | 'admin';

    // adminUsers/{uid}：claims 的鏡像，只由 admin SDK 寫入
    type AdminUser = {
        uid: string;
        email: string;
        displayName: string;
        role: AdminRole;
        addedBy: string; // uid，第一位 owner 由 script 建立時填 'bootstrap'
        added: Timestamp;
    };

    type CountItem = { key: string; count: number };

    // 行程敘述的字數，median、p90、max 只算有寫的
    type DescriptionStats = {
        written: number;
        median: number;
        p90: number;
        max: number;
        buckets: CountItem[]; // '0' | '1-50' | ... | '1001-2000'
    };

    // adminStats/latest 與 adminSnapshots/{YYYY-MM}，只由 admin SDK 寫入
    type AdminStats = {
        computedAt: Timestamp;
        period?: string; // 'YYYY-MM'，只有 snapshot 才有
        users: {
            total: number;
            newThisMonth: number; // creationTime 落在 period 或當月
            dau: number; // lastRefreshTime 在 1 天內
            wau: number; // 7 天內
            mau: number; // 30 天內
            dormant90d: number; // 超過 90 天沒活躍
            withGear: number; // gearCount >= 1
            withTrip: number; // tripCount >= 1
            withPublicTrip: number; // tripShareCount >= 1
            byProvider: CountItem[]; // google.com / password / ...
            byLocale: CountItem[]; // en / zh-tw / ja / null→'unset'
            byCurrency: CountItem[];
        };
        gears: {
            total: number;
            active: number;
            archived: number;
            newThisMonth: number;
            perUserAvg: number; // 只算 userMeta 存在的使用者，含 0
            perUserMedian: number;
            perUserBuckets: CountItem[]; // '0' | '1-10' | '11-50' | '51-100' | '100+'
            byCategory: CountItem[];
            topBrands: CountItem[]; // Top 30，內建品牌用 key、自訂品牌用 'custom:' + 正規化名稱
            topCustomBrands: CountItem[]; // Top 50，候選加入內建品牌清單
            byArchiveReason: CountItem[];
            withPhoto: number;
            withPrice: number;
            bySource: CountItem[]; // csv / lp / manual
        };
        trips: {
            total: number;
            private: number;
            public: number;
            newThisMonth: number;
            perUserAvg: number;
            avgGearsPerTrip: number; // gears + wornGears 的種類數
            emptyTrips: number; // 0 件裝備
            byDateMode: CountItem[];
            withBanner: number;
            publicAvgBaseWeight: number; // 來自 tripShare.baseWeight（g）
            description?: DescriptionStats; // 舊的統計資料沒有
        };
        publicTrips: {
            totalViews: number;
            topViewed: TopTrip[]; // Top 20，依累計 viewCount
            viewCounts: Record<string, number>; // tripId → viewCount，用來算月增量
            topCreators: TopCreator[]; // Top 10，依公開行程數
        };
    };

    type TopTrip = {
        tripId: string;
        title: string;
        ownerName: string;
        ownerEmail: string;
        viewCount: number;
        published?: Timestamp;
    };

    type TopCreator = {
        uid: string;
        displayName: string;
        email: string;
        count: number;
    };

    // adminSnapshots/backfill：一次性回補，只存每月新增量
    type AdminBackfill = {
        computedAt: Timestamp;
        months: Record<
            string, // 'YYYY-MM'
            { newUsers: number; newGears: number; newTrips: number }
        >;
    };

    // callable getAdminUsers 的回傳列（不存進 Firestore）
    type AdminUserRow = {
        uid: string;
        email: string;
        displayName: string;
        provider: string;
        created: string | null; // ISO string
        lastActive: string | null; // ISO string
        gearCount: number;
        tripCount: number;
        tripShareCount: number;
        locale: Locale | null;
    };

    type Locale = 'en' | 'zh-tw' | 'ja' | 'ko';

    type CategoryData = { icon: string; color: string };

    type StorageFile = {
        url: string;
        fileName: string;
    };

    type ThumbnailSize = 'xs' | 'sm' | 'md';

    type StorageImage = StorageFile & {
        thumbnails?: Record<ThumbnailSize, StorageFile>;
    };

    type GearRole = 'owner' | 'co-owner';
    type DefaultGearCategory =
        | 'accessories'
        | 'packs'
        | 'clothing'
        | 'cooking'
        | 'electronics'
        | 'photography'
        | 'hydration'
        | 'shelter'
        | 'sleeping'
        | 'tools'
        | 'others';
    // id of a category created by the user: `c_` + 20 letters or digits
    type CustomGearCategoryId = `c_${string}`;
    type GearCategory = DefaultGearCategory | CustomGearCategoryId;
    // `name` is missing for a default category which was not renamed, so it is
    // still translated. `icon` is a key of GEAR_CATEGORY_ICONS and `color` one of
    // GEAR_CATEGORY_COLORS.
    type GearCategoryConfig = {
        id: Exclude<DefaultGearCategory, 'others'> | CustomGearCategoryId;
        name?: string;
        icon: string;
        color: string;
    };
    type GearBrand = {
        key?: string;
        custom?: string;
    };
    type GearArchiveReason =
        'unused' | 'sold' | 'given' | 'trashed' | 'lost' | 'broken' | 'other';

    type GearAction =
        | 'edit'
        | 'add-to-gears'
        | 'archive'
        | 'unarchive'
        | 'delete'
        | 'remove'
        | 'move-to-gears'
        | 'move-to-worn';

    type GearSource = 'csv' | 'lp';

    type Gear = {
        id: string;
        name: string;
        role: Record<string, GearRole>;
        weight: number; // grams
        brand?: GearBrand;
        category: GearCategory;
        isForOneTrip?: boolean;
        isArchived?: boolean;
        archiveReason?: GearArchiveReason;
        archiveNote?: string;
        created?: Timestamp;
        updated?: Timestamp;
        archived?: Timestamp;
        photo?: StorageImage;
        description?: string;
        privateNote?: string; // for owner only, not shared in trip share
        price?: number;
        currency?: CurrencyCode;
        acquiredDate?: string; // ISO string or Date
        purchasedFrom?: string; // shop, gift, second-hand..., for owner only
        productUrl?: string; // http(s) only, for owner only
        imgUrl?: {
            sm: string;
            lg: string;
        };
        source?: GearSource;
    };
    type EditingGear = Partial<Gear>;
    type GearWithQuantity = Gear & { quantity: number };
    type UserGears = Record<string, Gear>;
    type GearWithAnniversary = Gear & {
        age: number;
        daysUntilAnniversary: number;
        anniversaryDate: Date;
    };

    type TripRole = 'owner' | 'participant';
    type TripGear = {
        id: string;
        quantity: number;
    };
    type TripGearType = 'gears' | 'wornGears';
    type TripPackingSection = 'gears' | 'wornGears' | 'consumables';
    type TripPacking = {
        gears?: Record<string, boolean>;
        wornGears?: Record<string, boolean>;
        consumables?: Record<string, boolean>;
    };
    type TripDateMode = 'single' | 'multi';
    type Trip = {
        id: string;
        title: string;
        description: string;
        dateMode?: TripDateMode;
        startDate?: string;
        endDate?: string;
        created?: Timestamp;
        updated?: Timestamp;
        published?: Timestamp;
        role: Record<string, TripRole>;
        gears: Record<string, TripGear>;
        wornGears: Record<string, TripGear>;
        consumables: Record<string, Consumable>;
        isPublished?: boolean;
        bannerImage?: StorageImage;
        packing?: TripPacking;
    };
    type EditingTrip = Partial<Trip>;

    // position on the photo: 0 ~ 1, relative to its width and height
    type TripPhotoTag = {
        id: string;
        type: 'gear' | 'consumable';
        itemId: string;
        x: number;
        y: number;
    };
    // where the item of a tag is on the photo, written by functions-vision
    type TripPhotoShape = {
        // the position of the tag it was computed for: outdated if the tag moved
        x: number;
        y: number;
        // how sure it is, 0 ~ 1: about 0.96 is good enough to draw the outline
        score: number;
        model: string;
        // 0 ~ 1 like the position, both missing if nothing was found
        box?: [left: number, top: number, right: number, bottom: number];
        outline?: number[]; // [x, y, x, y, ...]
    };
    type TripPhotoImage = StorageFile & { width: number; height: number };
    // tripPhoto/{tripId}_{slot}. The slots limit the number of photos of a trip,
    // as rules can't count docs: `order` decides the display order.
    type TripPhoto = {
        id: string;
        ownerUid: string;
        tripId: string;
        order: number;
        image: TripPhotoImage;
        thumbnail: TripPhotoImage;
        tags: TripPhotoTag[];
        gearIds: string[]; // unique gears of `tags`, to find the photos of a gear
        shapes?: Record<string, TripPhotoShape>; // by the id of the tag
        created?: Timestamp;
        updated?: Timestamp;
    };
    type TripSharePhoto = Pick<
        TripPhoto,
        'id' | 'image' | 'thumbnail' | 'tags'
    > & {
        // by the id of the tag, only the ones that match it
        shapes?: Record<string, Omit<TripPhotoShape, 'model'>>;
    };

    type TripShare = Omit<Trip, 'gears' | 'wornGears' | 'packing'> & {
        gears: Record<string, GearWithQuantity>;
        wornGears: Record<string, GearWithQuantity>;
        owner: UserInfo;
        baseWeight: number;
        consumablesWeight: number;
        packWeight: number;
        wornWeight: number;
        locale?: Locale;
        // the owner's categories used by this trip, in display order. Missing if
        // the owner never changed them: the default ones apply.
        gearCategories?: GearCategoryConfig[];
        consumableCategories?: ConsumableCategoryConfig[];
        // in display order, missing without photos
        photos?: TripSharePhoto[];
        tripShareCreated?: Timestamp;
    };

    type TripMeta = {
        tripId: string;
        viewCount: number;
        ogImageUrl?: string;
    };

    type UserInfo = {
        displayName: string;
        photoURL: string;
    };

    type UserAvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

    type DefaultConsumableCategory =
        | 'food'
        | 'drinks'
        | 'fuel'
        | 'cosmetics'
        | 'sanitary'
        | 'medical'
        | 'others';
    type ConsumableCategory =
        DefaultConsumableCategory | CustomConsumableCategoryId;
    // like `GearCategoryConfig`, but always gray. `icon` is a key of
    // CONSUMABLE_CATEGORY_ICONS.
    type ConsumableCategoryConfig = {
        id:
            | Exclude<DefaultConsumableCategory, 'others'>
            | CustomConsumableCategoryId;
        name?: string;
        icon: string;
    };
    // same format as `CustomGearCategoryId`
    type CustomConsumableCategoryId = `c_${string}`;
    type Consumable = {
        id: string;
        name: string;
        weight: number; // grams
        category: ConsumableCategory;
        quantity?: number;
    };
    type EditingConsumable = Partial<Consumable>;

    type WeightBarChartSubItem = {
        weight: number;
        label: string;
    };
    type WeightBarChartItem = {
        weight: number;
        label: string;
        color: string;
        addBorder?: boolean;
        subItems?: WeightBarChartSubItem[];
    };

    type BrandData = {
        name: string;
        originalName?: string;
        aliases?: string[];
    };

    // archived: user_num, trip_num

    type PhotoCompressorOptions = {
        maxWidth?: number;
        maxHeight?: number;
        width?: number;
        height?: number;
        resize?: 'none' | 'cover' | 'contain';
    };

    type ThumbnailOption = {
        width: number;
        height: number;
        name: ThumbnailSize;
    };

    type ProfileData = {
        displayName: string;
        photoURL: string;
    };

    type CurrencyCode =
        | 'TWD'
        | 'JPY'
        | 'USD'
        | 'CNY'
        | 'EUR'
        | 'HKD'
        | 'KRW'
        | 'GBP'
        | 'AUD'
        | 'CAD'
        | 'SGD'
        | 'NZD'
        | 'SEK'
        | 'CHF'
        | 'THB'
        | 'IDR'
        | 'MYR'
        | 'PHP'
        | 'VND';

    type Currency = {
        code: CurrencyCode;
        label: string;
        fraction: 0 | 2;
    };

    // event tracking, see utils/constants/analytics-schema.ts
    type AnalyticsEnv = 'production' | 'staging';
    type AnalyticsPlatform = 'desktop' | 'mobile' | 'pwa';
    type AnalyticsReferrer =
        'search' | 'social' | 'other' | 'direct' | 'internal';
    type AnalyticsModule =
        | 'acquisition' // 獲客與帳號
        | 'gear' // 裝備
        | 'import' // 匯入
        | 'trip' // 行程
        | 'packing' // 打包
        | 'sharing' // 分享
        | 'other'; // 其他
    type AnalyticsEventDefinition = {
        module: AnalyticsModule;
        label: string; // shown in /admin, Traditional Chinese only
        isOneTime?: true; // no repeat rate
        isGuestFacing?: true; // no member or repeat rate
        params?: Record<string, readonly string[]>; // name → allowed values
    };
    type AnalyticsFunnelStep = {
        events: readonly string[]; // any of them
        params?: Record<string, string>; // all of them have to match
    };
    type AnalyticsFunnelDefinition = {
        label: string;
        steps: readonly AnalyticsFunnelStep[];
        // only sessions which never signed in, or signed up
        isNewVisitorOnly?: true;
    };

    // real device performance, see utils/constants/analytics-schema.ts
    type PerformanceMetricName =
        'lcp' | 'inp' | 'cls' | 'fcp' | 'ttfb' | 'data_ready' | 'save';
    type PerformanceMetricDefinition = {
        label: string; // shown in /admin, Traditional Chinese only
        good: number; // up to and including this
        poor: number; // above this
        max: number; // anything above is a mistake
    };
    // `cold`: the code of the app had to be downloaded, `warm`: it was cached,
    // `in_app`: without loading the page
    type PerformanceLoad = 'cold' | 'warm' | 'in_app';
    type PerformanceSample = {
        name: PerformanceMetricName;
        value: number; // milliseconds, `cls` has no unit
        page: string;
        load: PerformanceLoad;
    };

    // body of `recordEvents`, sent as `text/plain`
    type EventBatchRequest = {
        batchId: string; // UUID, kept when a batch is sent again
        sessionId: string; // UUID
        sessionAgeMs: number;
        appCheckToken: string;
        idToken?: string;
        platform: AnalyticsPlatform;
        referrer: AnalyticsReferrer;
        events: {
            name: string;
            ageMs: number;
            params?: Record<string, string>;
        }[];
        metrics?: (PerformanceSample & { ageMs: number })[];
        appVersion: string; // short commit hash, or `unknown`
    };

    // `performanceBatches/{batchId}`, kept for about 90 days. Without the
    // member and the session
    type PerformanceBatch = {
        env: AnalyticsEnv;
        platform: AnalyticsPlatform;
        appVersion: string; // short commit hash, or `unknown`
        samples: PerformanceSample[];
        receivedAt: Timestamp;
        expireAt: Timestamp; // TTL field
    };

    // `performanceDaily/{env}_{YYYY-MM-DD}`, kept forever
    type PerformanceDaily = {
        env: AnalyticsEnv;
        date: string;
        total: number; // can be more than what `samplesJson` has room for
        // PerformanceRow[] as JSON: an array would be indexed per element
        samplesJson: string;
        computedAt: Timestamp;
    };
    type PerformanceRow = PerformanceSample & {
        platform: AnalyticsPlatform;
        version: string;
    };

    // `analyticsBatches/{batchId}`, kept for about 90 days
    type AnalyticsBatch = {
        env: AnalyticsEnv;
        sessionId: string;
        sessionStartedAt: Timestamp;
        memberKey?: string; // signed in only, a hash of the uid
        isExcluded?: true; // admins: `events` is empty, the session is ignored
        platform: AnalyticsPlatform;
        referrer: AnalyticsReferrer;
        // short commit hash. Versions which show `userGears` don't send it
        appVersion?: string;
        events: {
            name: string;
            at: Timestamp;
            params?: Record<string, string>;
        }[];
        receivedAt: Timestamp;
        expireAt: Timestamp; // TTL field
    };

    // `analyticsDailyMembers/{YYYY-MM-DD}`, kept for about 90 days
    type AnalyticsDailyMembers = {
        // AnalyticsMemberLists as JSON: an array would be indexed per element
        membersJson: string;
        expireAt: Timestamp; // TTL field
    };

    type AnalyticsMemberLists = {
        active: string[];
        events: Record<string, string[]>; // event name → member keys
    };

    type AnalyticsCount = {
        count: number;
        members: number;
        guestSessions: number;
    };

    // the parts which can be added up day by day
    type AnalyticsBreakdown = {
        // event → param → value → count
        params: Record<string, Record<string, Record<string, number>>>;
        // event → platform → count
        eventPlatforms: Record<
            string,
            Partial<Record<AnalyticsPlatform, number>>
        >;
        // sessions of members and guests
        sessionPlatforms: Partial<Record<AnalyticsPlatform, number>>;
        // only sessions which reached the first step of `acquisition`
        referrers: Partial<
            Record<AnalyticsReferrer, { sessions: number; signUps: number }>
        >;
        funnels: Record<string, number[]>; // sessions reaching each step
    };

    // members who used it on two or more days
    type AnalyticsPeriodCount = AnalyticsCount & { repeatMembers: number };

    type AnalyticsPeriod = AnalyticsBreakdown & {
        days: number; // days of the period with statistics
        active: {
            members: number;
            repeatMembers: number;
            guestSessions: number;
        };
        events: Record<string, AnalyticsPeriodCount>;
        // missing if none of the days has it
        withoutVersion?: {
            sessions: number; // one that goes past midnight counts twice
            lastDate?: string; // the last day there was one
        };
    };

    // days are dates in Asia/Taipei
    type AnalyticsDayStats = AnalyticsBreakdown & {
        date: string; // same as the doc id
        active: { members: number; guestSessions: number };
        events: Record<string, AnalyticsCount>;
        // active sessions of an `appVersion` that is not known. Days before
        // this was counted don't have it
        withoutVersion?: number;
    };

    // `analyticsDaily/{YYYY-MM-DD}`, kept forever
    type AnalyticsDaily = AnalyticsDayStats & {
        computedAt: Timestamp;
        // the N days ending on this one
        windows: Record<'7' | '30' | '90', AnalyticsPeriod>;
    };

    // `analyticsMonthly/{YYYY-MM}`, kept forever
    type AnalyticsMonthly = AnalyticsPeriod & {
        month: string;
        computedAt: Timestamp;
    };
}
