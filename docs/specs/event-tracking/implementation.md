# 自家事件追蹤與 Admin 事件分析（Event Tracking）實作規格

> 狀態：已實作（PR 129、136），規格定案於 2026-12-24
> 產品決策來源：[product-roadmap.md](../../plans/product-roadmap.md)「一、9」
> 埋點位置已對照 2026-12-24 的 `develop`（含 PR 122～124）。
> 實作時如果發現和本文件不一致，先停下來問，確認後程式和文件一起改。

## 目標

- 事件改由自家收集，移除 Firebase Analytics（GA4），在 `/admin` 直接看功能熱度、趨勢和漏斗。
- 補齊現有功能的埋點缺口，並訂出未來新功能的埋點標準。
- 會員和訪客都追蹤，但不記錄能直接認出個人的資料。

### 要能回答的問題

| 問題                             | 看什麼                                         |
| -------------------------------- | ---------------------------------------------- |
| 有多少人用這個功能？             | 會員使用率：用過的會員 ÷ 活躍會員              |
| 用過的人會再回來用嗎？           | 重複使用率：在 2 天以上用過的會員 ÷ 用過的會員 |
| 流程卡在哪一步？                 | 關鍵漏斗                                       |
| 從哪個入口用？用在什麼類別？     | 事件的參數分佈                                 |
| 在手機還是桌機用？               | 使用平台                                       |
| 新訪客從哪裡來？哪個來源會註冊？ | 訪客來源                                       |

### 回答不了的問題

- **上線前後的比較**：2a、2c、2d 和追蹤同時上線，沒有改版前的自家數據。
- **跨天的轉換**：漏斗只算同一個工作階段。隔週才公開行程這類行為，看 `/admin` 現有的整體比例。
- **原因**：看得出卡在哪一步，為什麼卡住要靠訪談。
- **完整人數**：開啟 GPC 或擋掉 reCAPTCHA 的人不會被記錄。用活躍會員數和 `adminStats` 的 MAU 對照，估計漏了多少。
- **小幅變化**：目前約 300 位使用者，幾個百分點的差異可能只是波動。

## 已確認的決策

| #   | 決策                                                                          | 理由                                                            |
| --- | ----------------------------------------------------------------------------- | --------------------------------------------------------------- |
| 1   | 會員用雜湊後的代號（HMAC），不存 uid                                          | 能算不重複人數，但看資料的人不知道是誰                          |
| 2   | 訪客只用工作階段 ID，不跨天識別                                               | 不長期追蹤訪客。代價是只能算「工作階段數」，不是人數            |
| 3   | 不算管理者的操作                                                              | 使用者不多，自己人的操作會讓數字失真                            |
| 4   | 後端先進 `master`，前端進 `develop`，跟「建立裝備體驗」（2a、2c、2d）一起上線 | 測試站和正式站共用 Firebase project，後端要先部署，前端才測得到 |
| 5   | 趨勢圖每個事件一張小圖                                                        | 事件的量級差很多，共用 Y 軸會看不出變化；和現有趨勢頁一致       |
| 6   | 瀏覽器開啟 Global Privacy Control（GPC）時不收集                              | 尊重使用者明確表達的選擇                                        |
| 7   | GA4 收到前端上線那一刻為止，不和自家追蹤並行                                  | 留作改版前的參考。兩邊的計算口徑不同，數字不能直接相比          |
| 8   | 事件經由 Cloud Function 寫入，不開放前端直接寫 Firestore                      | 能驗證 App Check、過濾事件和參數，也不必開放訪客寫入的 rules    |
| 9   | 原始事件和會員代號清單約保留 90 天，不含代號的統計永久保留                    | 控制資料量，也不長期保存個別行為                                |
| 10  | 參數只收固定選項，不收 `trip_id`、名稱、網址、數量原值、自由輸入值            | 公開行程的 ID 查得到作者，會讓雜湊失去意義                      |
| 11  | 記錄使用平台（桌機、手機、已安裝的 PWA）                                      | 驗證「用手機邊打包邊建裝備」的假設，也補上 iOS 記不到安裝的缺口 |
| 12  | 記錄訪客來源的分類，不存網址                                                  | 移除 GA4 後就沒有這項資料；完整網址可能含個人資訊               |

## 名詞

| 名詞       | 定義                                                                                             |
| ---------- | ------------------------------------------------------------------------------------------------ |
| 工作階段   | 同一個分頁內的連續使用。閒置超過 30 分鐘、持續超過 24 小時、登出、或關掉分頁後，就是新的工作階段 |
| 會員人數   | 期間內觸發過事件的不重複會員代號數                                                               |
| 訪客階段數 | 期間內觸發過事件、而且整個階段都沒登入的工作階段數。同一人隔天再來會再算一次                     |
| 觸發次數   | 事件總數，會員和訪客都算                                                                         |
| 活躍       | 期間內觸發過**任何**事件。活躍會員是會員使用率的分母，各事件的人數會重疊，不能相加代替           |
| 會員使用率 | 該事件的會員人數 ÷ 活躍會員人數                                                                  |
| 重複使用率 | 期間內在 **2 個以上統計日**觸發過該事件的會員 ÷ 該事件的會員人數                                 |
| 統計日     | 一律以 Asia/Taipei 的日期為準                                                                    |

會員人數和訪客階段數**分開顯示，不相加**，因為單位不同。

## 架構

```
analyticsUtils.log()
  → 記憶體佇列（約 10 秒、滿 20 個、或頁面隱藏時送出）
  → recordEvents（HTTP function：驗證、過濾、換成會員代號）
  → analyticsBatches（原始事件，90 天）
  → aggregateAnalytics（每天 03:00）
      ├ analyticsDaily / analyticsMonthly（統計，永久）
      └ analyticsDailyMembers（每日會員代號清單，約 90 天）
  → /admin/events（只讀統計）
```

## 事件清單

### 共用定義：`utils/constants/analytics-schema.ts`（新增）

前後端共用的唯一來源：事件名稱、模組、中文名稱、允許的參數值、漏斗、平台和來源分類。

```ts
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
    label: string; // 後台顯示的繁中名稱
    isOneTime?: true; // 一次性：不計重複使用率
    isGuestFacing?: true; // 以訪客為對象：不計會員使用率和重複使用率
    params?: Record<string, readonly string[]>; // 參數名稱 → 允許的值
};

type AnalyticsPlatform = 'desktop' | 'mobile' | 'pwa';
type AnalyticsReferrer = 'search' | 'social' | 'other' | 'direct' | 'internal';
```

- 檔案**不能 import 其他檔案**：它會被複製到 `functions/src/shared/`，路徑別名和 Nuxt auto import 在那裡都不能用。
- 後端分支會先於前端進 `master`，所以第一版就要列出下面全部 45 個事件。前端的 `ANALYTICS_EVENTS` 等到 P3 才補新的常數。
- 加單元測試，確認 `ANALYTICS_EVENTS` 的每個值、以及預設的裝備和消耗品類別 key 都在 schema 裡，避免漏加而被後端丟掉。

### 參數允許的值

| 參數                  | 允許的值                                                                                                                                                                                     | 說明                                                              |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `sign_in_method`      | `google`                                                                                                                                                                                     | email 登入目前沒有畫面入口，之後開放時再加                        |
| `page_name`           | `home`、`trip-share`                                                                                                                                                                         |                                                                   |
| `container_name`      | `hero`、`key-features`                                                                                                                                                                       |                                                                   |
| `locale`              | `en`、`zh-tw`、`ja`、`ko`                                                                                                                                                                    |                                                                   |
| `gear_category`       | 預設裝備類別的 key、`custom`                                                                                                                                                                 | 自訂類別的 ID 一律換成 `custom`，用 `isCustomGearCategoryId` 判斷 |
| `consumable_category` | 預設消耗品類別的 key、`custom`                                                                                                                                                               | 2d 上線後會有自訂分類，同樣換成 `custom`                          |
| `is_first`            | `true`、`false`                                                                                                                                                                              | 是否為裝備庫的第一件。取代 `user_gear_num`                        |
| `source`              | `gears`、`trip`（打開新增）；`gears`、`trip`、`archived`（打開裝備）；`library`、`new`、`photo`（加入行程）；`trip`、`trip-share`、`gear`（打開照片）；`categories`、`gear-form`（新增分類） | 從哪個入口開始                                                    |
| `import_size`         | `1-10`、`11-30`、`31+`                                                                                                                                                                       | 取代 `import_gear_num` 的原值                                     |
| `archive_reason`      | `unused`、`sold`、`given`、`trashed`、`lost`、`broken`、`other`                                                                                                                              | 只收選項，不收備註文字                                            |
| `date_mode`           | `single`、`multi`                                                                                                                                                                            |                                                                   |

**移除的參數**：`trip_id`、`user_trip_num`、`user_gear_num`、`import_gear_num`。使用者的行程數和裝備數分佈，`adminStats` 已經有了。

### 全部事件（45 個）

「新」是這次新增的 17 個；其餘 28 個沿用現有名稱和觸發點，只調整參數。

| 模組       | 事件                              | 新  | 觸發時機                                                                                         | 參數                          |
| ---------- | --------------------------------- | :-: | ------------------------------------------------------------------------------------------------ | ----------------------------- |
| 獲客與帳號 | `view_landing_page`               |     | 進入 `/`                                                                                         |                               |
| 獲客與帳號 | `view_public_trips_page`          | ✅  | 進入 `/public-trips`                                                                             |                               |
| 獲客與帳號 | `click_cta_button`                |     | 點首頁或公開行程頁的 CTA                                                                         | `page_name`、`container_name` |
| 獲客與帳號 | `click_trip_share_example_button` |     | 點首頁的公開行程範例                                                                             |                               |
| 獲客與帳號 | `click_sign_in_button`            |     | 點 Google 登入                                                                                   | `sign_in_method`              |
| 獲客與帳號 | `sign_up`                         | ✅  | 第一次登入、建立帳號成功                                                                         | `sign_in_method`              |
| 獲客與帳號 | `sign_in`                         |     | **既有帳號**登入成功                                                                             | `sign_in_method`              |
| 獲客與帳號 | `sign_out`                        |     | 登出                                                                                             |                               |
| 獲客與帳號 | `install_pwa`                     | ✅  | 瀏覽器的 `appinstalled` 事件                                                                     |                               |
| 裝備       | `view_gears_page`                 |     | 進入 `/gears`                                                                                    |                               |
| 裝備       | `open_gear`                       | ✅  | 打開裝備資料。從沒打開變成打開才記一次；打開後切換到其他裝備不重複記                             | `source`                      |
| 裝備       | `open_create_gear`                | ✅  | 打開新增裝備面板                                                                                 | `source`、`is_first`          |
| 裝備       | `create_gear`                     |     | 新增裝備成功                                                                                     | `gear_category`、`is_first`   |
| 裝備       | `edit_gear`                       | ✅  | 裝備資料儲存成功，**每次打開裝備最多記一次**                                                     |                               |
| 裝備       | `archive_gear`                    | ✅  | 封存成功                                                                                         | `archive_reason`              |
| 裝備       | `delete_gear`                     | ✅  | 從裝備庫刪除成功                                                                                 |                               |
| 裝備       | `view_gear_categories_page`       | ✅  | 進入 `/gear-categories`                                                                          |                               |
| 裝備       | `create_gear_category`            | ✅  | 新增自訂分類成功。改名、排序、換圖示和刪除不記                                                   | `source`                      |
| 匯入       | `start_import_gears`              |     | 進入 `/import-gears-from-csv`                                                                    |                               |
| 匯入       | `download_import_gears_template`  |     | 下載 CSV 範本                                                                                    |                               |
| 匯入       | `upload_import_gears_data`        |     | 檔案（CSV 或 XLSX）解析成功、進入選擇步驟                                                        |                               |
| 匯入       | `complete_import_gears`           |     | CSV 匯入成功                                                                                     | `import_size`                 |
| 匯入       | `start_lighterpack_import`        | ✅  | 送出**通過格式檢查**的 LighterPack 連結                                                          |                               |
| 匯入       | `convert_lighterpack_gears`       | ✅  | AI 轉換成功，而且至少有一件可匯入                                                                |                               |
| 匯入       | `complete_lighterpack_import`     | ✅  | LighterPack 匯入成功                                                                             | `import_size`                 |
| 行程       | `view_trips_page`                 |     | 進入 `/trips`                                                                                    |                               |
| 行程       | `view_trip_page`                  | ✅  | 進入 `/trip/[id]`                                                                                |                               |
| 行程       | `create_trip`                     |     | 建立行程成功                                                                                     | `date_mode`                   |
| 行程       | `clone_trip`                      |     | 複製行程成功                                                                                     | `date_mode`                   |
| 行程       | `add_gear_to_trip`                | ✅  | 從裝備庫選好、在行程中新增裝備、或標註照片時順便加入行程成功。一次加多件只記一次，**改數量不算** | `source`                      |
| 行程       | `create_consumable`               |     | 新增消耗品成功                                                                                   | `consumable_category`         |
| 行程       | `upload_trip_banner_image`        |     | 上傳行程封面                                                                                     |                               |
| 行程       | `upload_trip_photo`               |     | 上傳行程照片                                                                                     |                               |
| 行程       | `tag_trip_photo`                  |     | 在照片上標註裝備或消耗品，**儲存成功後**才記                                                     |                               |
| 行程       | `open_trip_photo`                 | ✅  | 打開照片大圖。每次打開只記一次，左右滑動不記；移動或移除標註、調整順序、刪除照片也不記           | `source`                      |
| 打包       | `view_trip_packing_page`          |     | 進入 `/trip/[id]/packing`                                                                        |                               |
| 打包       | `start_trip_packing`              | ✅  | 每次進入打包頁後**第一次勾選**。之前勾過一部分、回來繼續打包也算                                 |                               |
| 打包       | `complete_trip_packing`           |     | 全部打包完成                                                                                     |                               |
| 打包       | `reset_trip_packing`              |     | 重設打包清單                                                                                     |                               |
| 分享       | `publish_trip`                    |     | 公開行程                                                                                         |                               |
| 分享       | `unpublish_trip`                  |     | 取消公開                                                                                         |                               |
| 分享       | `copy_share_trip_link`            |     | 複製公開連結                                                                                     |                               |
| 分享       | `view_trip_share_page`            |     | 進入 `/trip-share/[id]`                                                                          |                               |
| 其他       | `change_locale`                   |     | 切換語言                                                                                         | `locale`                      |
| 其他       | `click_feedback_button`           |     | 點意見回饋                                                                                       |                               |

已知限制：iOS 沒有 `appinstalled` 事件，所以 `install_pwa` 不含 iPhone 和 iPad，後台要在這個事件旁註明。實際使用已安裝版本的比例看使用平台的 `pwa`，iOS 也算得到。

### 工作階段資訊：平台與來源

這兩項屬於工作階段，不是事件參數。每批都帶，彙總時以該階段最早的一批為準。

| 平台      | 判斷方式                                                              |
| --------- | --------------------------------------------------------------------- |
| `pwa`     | `isStandaloneDisplay()` 為真，不分手機和桌機                          |
| `mobile`  | 不是 `pwa`，而且 `matchMedia('(pointer: coarse)')` 成立；平板算在這裡 |
| `desktop` | 其他                                                                  |

| 來源       | 判斷方式（`document.referrer` 的 hostname）                                                            |
| ---------- | ------------------------------------------------------------------------------------------------------ |
| `internal` | 自己的網域、Firebase 登入網域、`accounts.google.com`；以及同一分頁因閒置、滿 24 小時或登出而換的新階段 |
| `search`   | 搜尋引擎：Google、Bing、Yahoo、DuckDuckGo                                                              |
| `social`   | Facebook、Instagram、Threads、X、LINE、Reddit、YouTube、PTT、Dcard                                     |
| `other`    | 其他網站                                                                                               |
| `direct`   | 沒有 referrer                                                                                          |

- 先判斷 `internal` 再判斷 `search`，否則 Google 登入完會被算成搜尋。
- **只送分類**。網址和 hostname 都不離開瀏覽器。
- 已知限制：很多 App 內建瀏覽器和聊天軟體不帶 referrer，會算成 `direct`，所以 `social` 是低估值。後台要註明。

### 漏斗（第一版）

以**工作階段**為單位。每一步都要發生在前一步之後，中間可以穿插其他事件。每個階段在每個漏斗最多算一次。

| key                  | 名稱             | 步驟                                                                                                              |
| -------------------- | ---------------- | ----------------------------------------------------------------------------------------------------------------- |
| `acquisition`        | 獲客             | `view_landing_page`、`view_trip_share_page` 或 `view_public_trips_page` 任一 → `click_sign_in_button` → `sign_up` |
| `activation`         | 註冊後開始使用   | `sign_up` → `create_gear`、`create_trip`、`complete_import_gears` 或 `complete_lighterpack_import` 任一           |
| `first_gear`         | 第一件裝備       | `open_create_gear`（`is_first: true`）→ `create_gear`（`is_first: true`）                                         |
| `csv_import`         | CSV 匯入         | `start_import_gears` → `upload_import_gears_data` → `complete_import_gears`                                       |
| `lighterpack_import` | LighterPack 匯入 | `start_lighterpack_import` → `convert_lighterpack_gears` → `complete_lighterpack_import`                          |
| `trip_gear`          | 行程加入裝備     | `create_trip` → `add_gear_to_trip`                                                                                |
| `photo_tag`          | 照片標註         | `upload_trip_photo` → `tag_trip_photo`                                                                            |
| `packing`            | 打包             | `view_trip_packing_page` → `start_trip_packing` → `complete_trip_packing`                                         |

- `acquisition` 只算**沒登入過、或在這個階段註冊**的工作階段。已登入的會員打開首頁，或舊會員回來登入，都不是獲客，算進去會讓轉換率偏低。
- 「建立行程 → 公開」不列入：常常跨好幾天，用工作階段計算會嚴重低估。
- `photo_tag`、`activation`、`packing` 要當成**低估值**看：隔天才回來標註、建立或繼續打包的人不會算進去。後台要在卡片上註明。
- **改漏斗步驟時要換新的 key**（例如 `csv_import_v2`）。每天的結果是永久保存的，沿用同一個 key 會把兩種口徑加在一起。

### 未來新功能的埋點標準

1. 命名用 `動詞_對象`、snake_case，沿用現有動詞：`view`、`click`、`open`、`start`、`create`、`complete`、`upload`。
2. 只記能影響產品決策的行為。搜尋、排序、展開收合這類高頻操作不記。
3. 「成功」類事件在寫入成功後才記；「開始」類事件在使用者主動觸發時記。
4. 多步驟流程至少要有開始和完成兩個事件，並考慮加一個漏斗。
5. 參數只用固定選項，不放 ID、名稱、網址、數量原值或使用者輸入的文字。
6. 新事件要同時加到 `analytics-schema.ts` 和 `ANALYTICS_EVENTS`。**後端要先部署**，否則新事件會被白名單丟掉。
7. 功能規格要列出它的事件。

## 資料模型

### `analyticsBatches/{batchId}`：原始事件

```ts
type AnalyticsBatch = {
    env: 'production' | 'staging';
    sessionId: string;
    sessionStartedAt: Timestamp;
    memberKey?: string; // 有登入才有
    isExcluded?: true; // 管理者：events 是空的，整個階段不計
    platform: AnalyticsPlatform;
    referrer: AnalyticsReferrer;
    events: { name: string; at: Timestamp; params?: Record<string, string> }[];
    receivedAt: Timestamp;
    expireAt: Timestamp; // receivedAt + 90 天，TTL 欄位
};
```

- 一批一份文件，不是一個事件一份：寫入次數約少一個數量級。
- `batchId` 由前端隨機產生，重送時沿用，後端用 `create()` 寫入。已存在就當成功，所以重送不會重複計算。不能用「sessionId ＋ 序號」：複製分頁會連 `sessionStorage` 一起複製，兩個分頁會撞號。
- 時間以伺服器為準：`at = receivedAt − 前端回報的經過毫秒數`。這樣裝置時鐘不準也沒關係。

### `analyticsDailyMembers/{YYYY-MM-DD}`：每日會員代號清單

```ts
type AnalyticsDailyMembers = {
    // JSON 字串：{ active: memberKey[]; events: Record<事件名稱, memberKey[]> }
    membersJson: string;
    expireAt: Timestamp; // 統計日結束 + 91 天，TTL 欄位
};
```

- **為什麼需要**：不重複人數不能用每天的數字相加，要有名單才能算 7／30／90 天的聯集。重複使用人數也靠它：同一個代號出現在 2 份以上的清單。有了每日清單，每晚只要讀 90 份小文件，不必重讀 90 天的原始事件。
- **為什麼是字串**：Firestore 會替陣列的每個元素建索引，單一文件的索引數有上限。後端也不需要查詢裡面的內容。
- 保留 91 天而不是 90 天，是因為 90 天區間的最後一次計算發生在隔天凌晨。

### `analyticsDaily/{YYYY-MM-DD}`：每日統計（永久）

```ts
type AnalyticsCount = {
    count: number;
    members: number;
    guestSessions: number;
};

// 可以逐日相加的部分
type AnalyticsBreakdown = {
    params: Record<string, Record<string, Record<string, number>>>; // 事件 → 參數 → 值 → 次數
    eventPlatforms: Record<string, Partial<Record<AnalyticsPlatform, number>>>; // 事件 → 平台 → 次數
    sessionPlatforms: Partial<Record<AnalyticsPlatform, number>>; // 工作階段數，會員和訪客都算
    referrers: Partial<
        Record<AnalyticsReferrer, { sessions: number; signUps: number }>
    >; // 只算進入獲客漏斗第一步的階段
    funnels: Record<string, number[]>; // 每一步的工作階段數
};

// 期間大於一天才有重複使用
type AnalyticsPeriodCount = AnalyticsCount & { repeatMembers: number };

type AnalyticsPeriod = AnalyticsBreakdown & {
    days: number; // 期間內實際有資料的天數
    active: { members: number; repeatMembers: number; guestSessions: number };
    events: Record<string, AnalyticsPeriodCount>;
};

type AnalyticsDaily = AnalyticsBreakdown & {
    date: string; // 同 doc id
    computedAt: Timestamp;
    active: { members: number; guestSessions: number };
    events: Record<string, AnalyticsCount>;
    windows: Record<'7' | '30' | '90', AnalyticsPeriod>; // 含當天，往回 N 天
};
```

- 「較前期」直接拿 N 天前那份文件的同一個 `windows[N]` 來比，不需要保留 180 天的原始事件。
- **活躍、重複使用、平台和來源從第一天就要存**。原始事件約 90 天後就刪除，之後才加的話，前面的資料無法重算。

### `analyticsMonthly/{YYYY-MM}`：每月統計（永久）

```ts
type AnalyticsMonthly = AnalyticsPeriod & {
    month: string;
    computedAt: Timestamp;
};
```

型別放 `types/types.d.ts`，functions 已經會讀這個檔案。

## Firestore rules（新增）

```
match /analyticsDaily/{doc}   { allow read: if isAdmin(); allow write: if false; }
match /analyticsMonthly/{doc} { allow read: if isAdmin(); allow write: if false; }
```

`analyticsBatches` 和 `analyticsDailyMembers` **不寫 rule**，維持預設拒絕：連管理者都不能從前端讀原始資料。加測試確認。

## Cloud Functions（`functions/src/analytics/`）

| 檔案                         | 類型                             | 做什麼                                                  |
| ---------------------------- | -------------------------------- | ------------------------------------------------------- |
| `record-events.ts`           | `onRequest` `recordEvents`       | 驗證、過濾、寫入 `analyticsBatches`                     |
| `aggregate-analytics.ts`     | schedule `0 3 * * *` Asia/Taipei | 計算並寫入每日、每月統計和會員清單                      |
| `parse-event-batch.ts`       | 純函式                           | 檢查請求內容，依 schema 過濾事件和參數                  |
| `compute-daily-analytics.ts` | 純函式                           | 原始批次 → 當日統計、漏斗、會員清單、重複使用、區間合併 |

純函式不碰 Firestore，可以直接單元測試。

### `recordEvents`

設定：`maxInstances: 2`、`concurrency: 80`、`memory: '256MiB'`、`timeoutSeconds: 10`、`secrets: [ANALYTICS_HASH_KEY]`。低的 `maxInstances` 是成本上限：被灌流量時寧可掉事件，也不要帳單失控。

**請求**：`POST`，`Content-Type: text/plain`，內容是 JSON 字串。

```ts
type EventBatchRequest = {
    batchId: string; // UUID
    sessionId: string; // UUID
    sessionAgeMs: number;
    appCheckToken: string;
    idToken?: string;
    platform: AnalyticsPlatform;
    referrer: AnalyticsReferrer;
    events: { name: string; ageMs: number; params?: Record<string, string> }[];
};
```

為什麼用 `text/plain`、token 放在內容裡：`sendBeacon` 不能自訂 header；`text/plain` 也不會觸發 CORS preflight，少一次來回。token 不能放在網址，會留在 log 裡。

**處理順序**（便宜的檢查放前面）：

| 步驟 | 檢查                                                                                                                    | 不符合時                    |
| ---- | ----------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| 1    | 只收 `POST`                                                                                                             | 405                         |
| 2    | `Origin` 在允許清單內，並決定 `env`                                                                                     | 403                         |
| 3    | `Sec-GPC: 1`                                                                                                            | 204，不寫入                 |
| 4    | 內容 ≤ 32 KiB                                                                                                           | 413                         |
| 5    | 單一 instance 記憶體內的限流：同一 IP 每分鐘 60 次。IP 只留在記憶體，不寫入、不記 log                                   | 429                         |
| 6    | 格式：ID 是 UUID、1～20 個事件、`ageMs` 在 0～1 小時、`sessionAgeMs` 在 0～24 小時、`platform` 和 `referrer` 是允許的值 | 400                         |
| 7    | App Check：`getAppCheck().verifyToken()`                                                                                | 401                         |
| 8    | 有 `idToken` 時 `verifyIdToken()`                                                                                       | 401（不能當成訪客，會算錯） |
| 9    | 依 schema 過濾：不認得的事件整個丟掉，不認得的參數只丟該參數                                                            | 全部被丟掉時回 204，不寫入  |
| 10   | 有 `adminRole` claim：寫入 `isExcluded: true`、`events: []`                                                             | 204                         |
| 11   | 寫入                                                                                                                    | 204                         |

- 步驟 5 只是盡力而為，instance 重啟就歸零。真正的防線是 App Check 和 `maxInstances`。不用現有的 `consumeRateLimit`：它每次要多一讀一寫。
- 步驟 10 要寫入而不是直接忽略，彙總時才能把管理者**登入前**的訪客事件一起排除。
- 回應要帶 `Access-Control-Allow-Origin`（回傳請求的 origin，不用 `*`）和 `Vary: Origin`。
- log 不能出現 token、uid、IP 或請求內容，只記錯誤類型和被丟掉的事件數。

**Origin 對照**

| Origin                                                              | `env`        |
| ------------------------------------------------------------------- | ------------ |
| `https://everygram.app`                                             | `production` |
| `https://everygram.netlify.app`、`https://*--everygram.netlify.app` | `staging`    |
| `http://localhost:*`、`http://127.0.0.1:*`，**只有在 emulator 裡**  | `production` |

emulator 算成 `production`，本機才能測整條流程。它用的是 `demo-everygram`，碰不到正式資料。

**會員代號**：`HMAC-SHA256(uid, ANALYTICS_HASH_KEY)`，取前 16 個 base64url 字元。這是**假名化，不是匿名**：拿得到金鑰和 uid 名單的人仍能還原，所以隱私權政策不能寫「完全匿名」。金鑰上線後不要更換，否則同一個會員會被算成兩個人。

**emulator**：假的 App Check token 過不了 `verifyToken()`。只在 `process.env.FUNCTIONS_EMULATOR === 'true'` 時改成只解碼、不驗簽章，和 callable 在 emulator 的行為一致。

### `aggregateAnalytics`

設定：`timeoutSeconds: 300`、`memory: '512MiB'`、`retryCount: 3`。

1. 用 `event.scheduleTime` 決定統計日（前一天），延遲執行時日期才不會錯。
2. 檢查最近 7 天有沒有缺 `analyticsDaily`，缺的由舊到新補算。最早只補到第一份原始資料那天。第一個有正式站資料的日子之前，什麼都不寫：後端比前端早上線，不然上線前的日子會永久存成 0。
3. 對每個統計日：
    1. 讀 `receivedAt` 從當天 00:00 起到隔天 03:00 的批次，只留 `env: 'production'`。只用到單一欄位索引，不需要複合索引。
    2. 依 `sessionId` 合併。任何一批有 `isExcluded` 就排除整個階段；任何一批有 `memberKey` 就整個階段都算那位會員。平台和來源取最早的一批。
    3. 事件依 `at` 落在哪一天計算次數、參數、事件的平台、會員清單和訪客階段數；同時算出不分事件的活躍會員和活躍訪客階段。
    4. 漏斗、階段的平台和來源依 `sessionStartedAt` 落在哪一天計算，所以每個階段只屬於一天，**可以逐日相加**。來源只算進入 `acquisition` 漏斗**第一步**的階段，`signUps` 是其中走完最後一步的階段數。
    5. 寫入 `analyticsDailyMembers`。
    6. 區間統計：`AnalyticsBreakdown`、次數和訪客階段數用前 N−1 天的 `analyticsDaily` 相加；會員數用 N 份會員清單取聯集，出現在 2 份以上的就是重複使用。
    7. 寫入 `analyticsDaily`。
4. 統計日是當月最後一天時，用同樣的方法寫入 `analyticsMonthly`。
5. 全部直接覆寫，重跑結果相同。

已知誤差，可以接受：

- 跨過午夜的訪客階段，在兩天的事件統計各算一次。
- 開始後延續到隔天 03:00 以後的階段，漏斗只算到 03:00。

### 成本估算

假設每天 100 個工作階段、每個送 3 批。**這是假設，不是實測**，上線後要用實際數字核對。

| 項目                      | 每天次數                                         |
| ------------------------- | ------------------------------------------------ |
| 寫入原始事件              | 約 300                                           |
| 彙總讀取                  | 約 300（當天批次）＋ 90（清單）＋ 89（每日統計） |
| 彙總寫入                  | 2～3                                             |
| TTL 刪除                  | 約 300                                           |
| 打開一次事件分析（90 天） | 約 91 讀                                         |

免費額度是每天 5 萬讀、2 萬寫、2 萬刪，和整個網站共用（[Firestore 價格](https://cloud.google.com/firestore/pricing)）。彙總的讀取量大致只跟當天流量有關，不會隨保留天數倍增。

## 前端

### 送出事件

`analyticsUtils.log(name, params)` 的呼叫方式不變，內部換掉。

| 檔案                         | 內容                                                                       |
| ---------------------------- | -------------------------------------------------------------------------- |
| `utils/analytics-queue.ts`   | 純邏輯：佇列、分批、工作階段更新。不碰 Firebase 和 DOM，可以單元測試       |
| `utils/analytics-session.ts` | 純函式：判斷平台和來源。不碰 DOM，由呼叫端傳入 hostname 等值，可以單元測試 |
| `utils/analytics-utils.ts`   | `log`、取得 token、送出、頁面生命週期                                      |

- **不能影響使用者**：`log` 不丟錯、不等待、不跳提示。取不到 App Check token（例如 reCAPTCHA 被擋）就安靜放棄。
- 不收集的情況：SSR、GPC 開啟、`nuxt dev` 連到真的 Firebase。emulator 照常送出。
- **送出時機**：佇列有第一個事件後約 10 秒、滿 20 個、頁面變成隱藏（`visibilitychange`、`pagehide`）、登出前。
- 一般情況用 `fetch`；頁面隱藏時用 `sendBeacon`。
- **token 要先拿好放在記憶體**：取得 token 是非同步的，頁面隱藏時來不及等。第一次 `log` 時就先取得，每次 `fetch` 前更新。
- 第一次送出前等 `userStore.isAuthReady`，否則已登入的會員會先被當成訪客。頁面先隱藏時直接送，同一階段後面的批次會補上會員代號。
- 失敗處理：網路錯誤、429、5xx 用同一個 `batchId` 重試一次；401 更新 token 後重試一次；其他 4xx 丟掉。佇列上限 100 個，超過丟最舊的。超過 1 小時的事件丟掉。
- 端點網址由 `projectId` 組出：`https://asia-northeast1-{projectId}.cloudfunctions.net/recordEvents`；emulator 用 `127.0.0.1:5001`。
- **工作階段**存在 `sessionStorage`（`eg_analytics_session`：id、開始時間、最後活動時間、平台、來源）。不能用時改存記憶體。Google redirect 登入會離開再回到同一個分頁，`sessionStorage` 會保留，獲客漏斗不會斷。

### 埋點修改

| 位置                                                                                 | 修改                                                                                                                                                                                                        |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `stores/user.ts` Google 登入（popup、redirect 共 3 處）                              | 用 `getAdditionalUserInfo(result)?.isNewUser` 分成 `sign_up` 和 `sign_in`。第 3 處沒有 `result`，改比對 `metadata.creationTime === metadata.lastSignInTime`                                                 |
| `stores/user.ts` `signOutUser`                                                       | **登出前**記錄並立即送出，之後開新的工作階段。現在是登出後才記，已經沒有會員身分；同一台裝置換人使用時也不會混在一起                                                                                        |
| `composables/use-gear-panel.ts` `openCreate`                                         | 記 `open_create_gear`。`source` 依有沒有 `section` 判斷                                                                                                                                                     |
| `composables/use-create-gear.ts`                                                     | `create_gear` 改用新參數；有 `trip` 時另外記 `add_gear_to_trip`（`source: 'new'`）                                                                                                                          |
| `composables/use-trip-gear-actions.ts` `onCompleteSelectGears`                       | 寫入成功後記 `add_gear_to_trip`（`source: 'library'`），不要讓關閉視窗等待寫入。不能記在 `setGearsToTrip` 裡，它也用來改數量                                                                                |
| `components/gear/GearDetailPanel.vue` `saveGear`                                     | `updateGear` 成功後記 `edit_gear`，同一次打開只記一次；只改行程內數量不算                                                                                                                                   |
| `components/gear/GearDetailPanel.vue`                                                | 面板從關閉變成打開、而且找得到裝備時記 `open_gear`，直接用網址打開也算。`source` 依所在頁面：`/gears`、`/trip/[id]`、`/archived-gears`                                                                      |
| `composables/use-trip-packing.ts` `toggleItem`                                       | 進入頁面後第一次勾選（不是取消勾選）時記 `start_trip_packing`。打包是先顯示、再批次儲存，所以和 `complete_trip_packing` 一樣在勾選當下記，不等寫入                                                          |
| `components/trip/TripPhotoSection.vue` `onSelectItem`                                | `tag_trip_photo` 移到 `save()` 回傳 `true` 之後才記，現在是儲存完成前就記；有 `section`（裝備原本不在行程裡）時另外記 `add_gear_to_trip`（`source: 'photo'`）。復原已移除的標註也會呼叫 `addTag`，不能記    |
| `TripPhotoSection.vue`、`TripSharePhotos.vue`、`GearTaggedPhotos.vue` 的 `openPhoto` | 記 `open_trip_photo`，`source` 依序是 `trip`、`trip-share`、`gear`                                                                                                                                          |
| `composables/use-archive-gear.ts`、`use-delete-gear.ts`                              | 成功後記錄                                                                                                                                                                                                  |
| `composables/use-category-editor.ts` `saveNew`                                       | `createCategory` 成功後記 `create_gear_category`，**只有裝備分類記**（消耗品分類共用這個檔案，沒有對應事件）。`source` 依 `isInPanel` 判斷：分類管理頁是 `categories`，裝備表單是 `gear-form`。不記分類名稱 |
| `pages/import-gears-from-lighterpack.vue`                                            | `onStart` 通過驗證後記開始；轉換成功後記轉換，要放在 `request !== lastRequest` 檢查**之後**，避免記到已放棄的那次；`ImportGearsWidget` 的 `complete` 記完成（已帶匯入件數）                                 |
| `plugins/analytics.client.ts`（新增）                                                | `appinstalled` 時記錄。不放在 `use-pwa-install.ts`：它只有手機選單會用到，其他頁面的安裝會漏記                                                                                                              |
| `pages/trip/[id]/index.vue`、`pages/public-trips.vue`、`pages/gear-categories.vue`   | `onMounted` 記頁面瀏覽                                                                                                                                                                                      |
| 其他現有呼叫點                                                                       | 只移除不再允許的參數；`import_gear_num` 換成 `import_size`。`ConsumablePanel.vue` 的自訂分類換成 `custom`                                                                                                   |

`EventParamKey` 從 `types.d.ts` 移到 `analytics-schema.ts`，由 schema 推導，傳錯參數名稱時 typecheck 會抓到。`pages/gears-editor.vue` 是未完成的頁面，不埋點。`tests/unit/trip-gear-actions.test.mjs` 會自己提供 auto import 的替身，要補上 `analyticsUtils` 和 `constants`。

### 移除 GA4

| 位置                       | 修改                                                             |
| -------------------------- | ---------------------------------------------------------------- |
| `utils/analytics-utils.ts` | 移除 `firebase/analytics`                                        |
| `plugins/firebase.ts`      | 移除 `measurementId`                                             |
| `nuxt.config.ts`           | 移除 `FIREBASE_MEASUREMENT_ID`                                   |
| `env.example`、`README.md` | 移除 `NUXT_PUBLIC_FIREBASE_MEASUREMENT_ID`                       |
| Netlify 環境變數           | **上線確認後**由使用者刪除 `NUXT_PUBLIC_FIREBASE_MEASUREMENT_ID` |

GA4 的歷史資料不匯入，也不主動刪除。

### `/admin/events` 事件分析

沿用後台規則：只有管理者能進、桌面版、只用繁體中文、不加 i18n key。

- `layouts/admin.vue` 導覽在「趨勢」後加「事件分析」。
- 右上角現有的「最後更新」和「重新計算」是 `adminStats` 的，和事件無關。頁面內另外顯示「事件統計到 {date}，每天凌晨更新」。
- **區間**：近 7／30／90 天，預設 30 天，一次套用到所有區塊。

| 區塊         | 內容                                                                                                                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 摘要         | 活躍會員、活躍訪客階段（都附較前期 %），以及使用平台的比例                                                                                                                                                                                             |
| 功能熱度排行 | 欄位：事件（中文名稱）、模組、次數、會員、**會員使用率**、**重複使用率**、訪客階段、次數較前期 %。依模組篩選；可依次數、會員使用率或重複使用率排序，預設會員使用率。schema 裡有、但次數是 0 的事件也要列出。**點一列展開**，看每個參數的分佈和平台比例 |
| 事件趨勢     | 核取方塊多選，每個事件一張折線圖，一列兩張。預設選熱度前 4 名。可切換「每日／每月」；每月顯示全部月份，不受區間影響。指標可切換次數、會員、訪客階段                                                                                                    |
| 關鍵漏斗     | 每個漏斗一張卡片，橫向長條圖。每一步顯示階段數、對前一步的轉換率；最後顯示整體轉換率                                                                                                                                                                   |
| 訪客來源     | 各來源的工作階段數、註冊數、註冊率。不顯示 `internal`，並註明 `social` 是低估值                                                                                                                                                                        |

- 資料讀取：除了趨勢，都只讀最新一份和 N 天前那份；趨勢讀 N 份每日文件。
- 會員使用率和重複使用率只看會員，訪客無法跨天識別。以訪客為對象的事件（`view_landing_page`、`view_public_trips_page`、`click_cta_button`、`click_trip_share_example_button`、`click_sign_in_button`、`view_trip_share_page`）在 schema 用 `isGuestFacing: true` 標記，兩欄都顯示「—」。
- `sign_up`、`install_pwa` 這類一次性事件的重複使用率沒有意義，也顯示「—」。在 schema 用 `isOneTime: true` 標記。
- 使用率的分母少於 10 位會員時，標示「樣本少，僅供參考」。
- 前期的 `days` 不足 N 天時，較前期顯示「—」；前期是 0、本期大於 0 時顯示「新」。不能顯示誤導的百分比。
- 沒有資料的日期顯示斷線，不補 0；有當天文件但沒有該事件才是 0。
- 漏斗第一步少於 30 個階段時，標示「樣本少，僅供參考」。
- 三種狀態都要有：讀取中、讀取失敗、還沒有資料。
- `AdminLineChart` 的 `months` prop 改名為 `labels`，讓它也能用於日期，並同步改 `pages/admin/trends.vue`。

### 隱私權政策

四個語言（`content/privacy-{zh-tw,en,ja,ko}.md`）都沒有提到 Google Analytics，所以是**新增**說明，不是移除。要和前端同一次上線。

內容要包含：

- 收集什麼：功能使用和頁面瀏覽事件、時間、少數固定選項、使用平台（桌機、手機、已安裝的 App）、從哪一類網站來（例如搜尋、社群）。不含裝備或行程的名稱和內容，也不記錄來源網址。
- 怎麼識別：會員用雜湊後的代號；訪客用只存在該分頁的隨機工作階段代號。
- 用途：了解功能使用狀況、改善產品。不做廣告，不出售。
- 保留：個別事件約 90 天後自動刪除，之後只留彙總數字。
- 選擇：瀏覽器開啟 GPC 就不收集。

「第六節 Cookie」要補上瀏覽器的 session storage。文字定稿前請使用者確認。

> 這份規格不是法律意見。是否需要額外的同意機制（例如歐盟使用者），要另外確認。

## 分支與上線順序

| 順序 | 分支                                             | 內容                                       | 進到                 |
| ---- | ------------------------------------------------ | ------------------------------------------ | -------------------- |
| 1    | `feature/event-tracking-backend`，從 `master` 建 | P1、P2：schema、functions、rules、部署設定 | PR → `master`        |
| 2    | —                                                | 把 `master` 合回 `develop`                 | `develop`            |
| 3    | `feature/event-tracking`，從 `develop` 建        | P3、P4：前端、後台頁、移除 GA4、隱私權     | 一個 PR → `develop`  |
| 4    | —                                                | 跟「建立裝備體驗」（2a、2c、2d）一起上線   | `develop` → `master` |

後端分支從 `master` 建，是平常「從 `develop` 建分支」的例外：`develop` 有很多還沒上線的前端改動，不能一起帶進去。rules 和 functions 合併進 `master` 就會自動部署，**合併前要先請使用者確認**。

### 一次性設定（使用者執行）

| 時機               | 要做的事                   | 為什麼                                                                                   |
| ------------------ | -------------------------- | ---------------------------------------------------------------------------------------- |
| 後端 PR 合併**前** | 建立 `ANALYTICS_HASH_KEY`  | 沒有這個 secret，functions 部署會失敗                                                    |
| 後端 PR 合併**前** | 本機先部署一次（視需要）   | 新增 secret 時，CI 的帳號可能缺權限，見 [deploy-functions.md](../../deploy-functions.md) |
| 後端部署**後**     | 設定兩個 collection 的 TTL | 沒設定的話，原始事件永遠不會刪除，和隱私權政策不符                                       |
| 正式上線**後**     | 刪除 Netlify 的 GA4 變數   | 確認新版正常後再刪，回復舊版時才不會壞                                                   |

建立金鑰。值直接從產生器送進 Secret Manager，不會顯示在畫面上，也不要貼進對話：

```bash
openssl rand -base64 32 | firebase functions:secrets:set ANALYTICS_HASH_KEY --data-file - --project everygram
```

設定 TTL：

```bash
gcloud firestore fields ttls update expireAt --collection-group=analyticsBatches --enable-ttl --project=everygram
```

```bash
gcloud firestore fields ttls update expireAt --collection-group=analyticsDailyMembers --enable-ttl --project=everygram
```

確認狀態：

```bash
gcloud firestore fields ttls list --project=everygram
```

TTL 通常在到期後一天內刪除，不是準時刪除（[Firestore TTL](https://firebase.google.com/docs/firestore/ttl.md)），所以對外一律寫「約 90 天」。

本機 emulator：在 `functions/.secret.local` 加一行 `ANALYTICS_HASH_KEY=local-test-key`（已被 git 忽略）。測試腳本要能在沒有這個檔案時自己提供假值，CI 才跑得過。

## 分階段與驗收

### P1：收集端點（後端分支）

- `analytics-schema.ts`、同步到 functions、`recordEvents`、`parse-event-batch.ts`、rules。
- `sync-shared-constants.mjs` 的 `FILES` 和 `deploy-functions.yml` 的 `paths` 都要加上 `analytics-schema.ts`。漏了後者，之後只改 schema 時不會自動部署。
- 驗收：
    - 單元測試：不認得的事件和參數被丟掉、各種上限、`ageMs` 換算時間、Origin 對照、不允許的 `platform` 或 `referrer` → 400。
    - emulator 測試：沒有 App Check → 401；壞的 ID token → 401；不允許的 Origin → 403；`Sec-GPC` → 204 且沒寫入；重送同一個 `batchId` 只有一份文件；文件裡沒有 uid。
    - 管理者的批次只留下空的 `isExcluded` 文件。
    - rules 測試：一般會員讀不到任何一個 collection；管理者只讀得到 `analyticsDaily` 和 `analyticsMonthly`；沒有人能寫。

### P2：每日彙總（後端分支）

- `compute-daily-analytics.ts`、`aggregateAnalytics`、型別。
- 驗收：
    - 單元測試和手算一致：同一會員兩天各一次，7 天會員數是 1、次數是 2；訪客階段後來登入，只算會員；管理者登入前的事件也被排除；測試站資料不計。
    - 活躍會員是不分事件的聯集，不是各事件相加；同一會員同一天用兩次不算重複使用，不同天才算。
    - 平台和來源取階段最早的一批；各來源的 `sessions` 加總等於獲客漏斗第一步，`signUps` 加總等於最後一步。
    - 每日的 `params`、平台、來源、漏斗相加，等於 `windows` 的值。
    - 漏斗：順序錯不算、同一階段重複只算一次、已登入會員不進獲客漏斗。
    - 台北時間午夜前後的事件落在正確的日期；月底產生每月統計。
    - 缺一天時會自動補算；重跑結果相同。
    - 部署後確認排程執行成功，兩個 TTL 都是啟用狀態。

### P3：前端埋點與移除 GA4（前端分支）

- `analytics-queue.ts`、`analytics-utils.ts`、全部埋點、移除 GA4。
- 驗收：
    - 單元測試：分批、閒置 30 分鐘或滿 24 小時後換工作階段、佇列上限、重試沿用 `batchId`、平台和來源的判斷（含 Google 登入回來是 `internal`）、schema 和 `ANALYTICS_EVENTS` 一致。
    - e2e（emulator）：走一次「新增裝備 → 建立行程 → 加入裝備」，資料庫裡有正確的事件；切到別的分頁會立即送出；GPC 開啟時沒有任何請求。
    - e2e：打開裝備後切換到另一件，`open_gear` 只有一筆；打包勾兩件，`start_trip_packing` 只有一筆。
    - 端點壞掉或被擋時，操作完全不受影響，也沒有提示。
    - build 產物和網路請求都沒有 Google Analytics。`npm run test:e2e:public` 通過。

### P4：事件分析頁與隱私權政策（前端分支）

- `/admin/events`、`AdminLineChart` 改 prop、四語言隱私權政策。
- 驗收：
    - 用假的 180 天資料確認五個區塊、區間切換、展開參數、排序、較前期、斷線、「新」和「—」的顯示都正確。
    - 一般帳號進不去。
    - 淺色和深色模式都看得清楚。
    - 在 `develop` 測試站操作後，`analyticsBatches` 有 `env: 'staging'` 的資料，而且不會進入統計。

### 上線後

- 隔天確認有第一份 `analyticsDaily`，抽查幾個事件是否合理。
- 一週後用實際的批次數核對成本估算。
- 滿 30 天後，用 30 天的活躍會員數對照 `adminStats` 的 MAU，估計有多少人沒被記錄。
- 「較前期」要等資料滿兩個區間才會出現：7 天區間要 14 天，90 天區間要 180 天。

## 檔案清單（預計）

```
utils/constants/analytics-schema.ts                 新增（前後端共用）
utils/constants/analytics-events.ts                 + 17 個事件
utils/analytics-queue.ts                            新增
utils/analytics-session.ts                          新增：平台與來源
utils/analytics-params.ts                           新增：app 的值 → 固定參數
plugins/analytics.client.ts                         新增：安裝 App
utils/analytics-utils.ts                            改寫
utils/admin-events.ts                               新增：使用率、排行、較前期、趨勢、漏斗的計算
types/types.d.ts                                    + Analytics*，移除 EventParamKey
functions/src/analytics/*.ts                        新增 4 個檔案
functions/src/index.ts                              + recordEvents、aggregateAnalytics
functions/scripts/sync-shared-constants.mjs         + analytics-schema.ts
.github/workflows/deploy-functions.yml              + paths
firestore.rules                                     + 2 個 collection
composables/use-admin-events.ts                     新增：讀統計
pages/admin/events.vue                              新增
components/admin/FunnelCard.vue                     新增
components/admin/LineChart.vue、pages/admin/trends.vue   months → labels
layouts/admin.vue                                   + 導覽
plugins/firebase.ts、nuxt.config.ts、env.example、README.md   移除 measurementId
content/privacy-{zh-tw,en,ja,ko}.md                 + 使用統計說明
埋點                                                 見「埋點修改」
tests/unit、tests/functions、tests/e2e、tests/firestore-rules.test.mjs   + 測試
docs/deploy-functions.md                            + secret、觸發路徑、TTL
```

## 不在這次範圍

- 留存率 cohort、跨天漏斗、即時數據、匯出 CSV。
- 個別會員的行為紀錄查詢：和決策 1 衝突。
- 編輯或刪除行程、取消封存、使用者設定等事件：需要時依「埋點標準」再加。
- 匯入 GA4 的歷史資料。
- 手機版後台。
