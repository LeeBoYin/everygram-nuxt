# Everygram 前端介面架構與拆分檢視

2026-12-21 · 六階段重構後 · 基準 `develop` / `24819b8`　／　[開啟互動元件地圖](ui-map.html)

**先看頁面如何組合，再看共用元件的影響範圍。** 改裝備庫時從 `/gears` 往下看。改 `GearPhoto` 時從元件反查哪些頁面需要驗證。互動地圖可在本機瀏覽器離線開啟，按三角形展開子層，點名稱切換檔案，瀏覽器上一頁可返回。

| 範圍               |  數量 | 判讀                                                                                                    |
| ------------------ | ----: | ------------------------------------------------------------------------------------------------------- |
| Vue 檔案           |   148 | 2 個入口、5 個版型、24 個頁面、117 個自訂元件                                                           |
| 產品頁面           |    15 | 會員 8 頁、首頁與公開內容 7 頁                                                                          |
| 其他頁面           |     9 | 後台 7 頁、設計預覽 2 頁，分開看待                                                                      |
| 可由入口追到的元件 |   117 | 108 個出現在產品路徑，其中 35 個只出現在一個產品路由。另有 9 個後台專用。沒有只供設計預覽使用的自訂元件 |
| 未找到入口         |     0 | 已移除 5 個沒有入口的舊元件                                                                             |
| Nuxt UI            | 19 種 | 18 種出現在產品、後台或錯誤頁，`USlideover` 只見於設計預覽                                              |

## 1. 從入口到畫面

[app.vue](../app.vue) 以 `UApp` 提供全站通知與提示設定，內層由 `NuxtLayout` 和 `NuxtPage` 切換當前畫面。`OfflineBanner`、`AppStatusChip`、`AppConfirmDialog`、`GearCardDialog` 是版型外的同層元件。網站進入 SPA 前另有 [載入畫面](../spa-loading-template.html)。[error.vue](../error.vue) 單獨匯入 `public-page`。

回饋訊息只有兩種，全站同一規則：

- 小膠囊（`useStatusChip().showStatus`）：使用者剛做的事成功了（已儲存、已複製、已還原、已移除、已移動、已發佈、已重置、已匯入等），可附「復原」。
- 大提示（`useAppToast` 的 `errorToast`／`offlineToast`）：失敗、離線，或需要使用者處理的事。

管理後台不在此規則內。

返回按鈕一律用 [useBack](../composables/use-back.ts)：App 內有上一頁就回上一頁，沒有（直接開連結、重新整理後）才去固定的上層頁。

對話框點背景等於取消；有未儲存內容時先詢問，處理中的視窗與分類衝突視窗不能關。

```mermaid
flowchart TD
  A["app.vue · UApp"] --> N["NuxtLayout / NuxtPage"]
  A --> O["離線提示、確認視窗、裝備詳情"]
  N --> M["會員 · 8 頁"]
  N --> P["公開內容與預覽 · 9 頁"]
  N --> B["admin · 7 頁"]
  M --> U["user-page · 3 頁"]
  M --> S["sub-page · 5 頁"]
  P --> L["public-page · 4 頁"]
  P --> D["doc-page · 3 頁"]
  P --> I["自行排版 · 2 頁"]
  E["error.vue"] --> L
```

| 版型                                      | 共同結構以外的職責                                                              |
| ----------------------------------------- | ------------------------------------------------------------------------------- |
| [user-page](../layouts/user-page.vue)     | 桌面導覽、手機大標題與浮動底部導覽、鍵盤狀態、分頁捲動位置、離線畫面            |
| [sub-page](../layouts/sub-page.vue)       | 返回上一層的規則、頁首操作區、離線畫面                                          |
| [public-page](../layouts/public-page.vue) | 手機版 `UserMobileMenuV2`、公開內容與預覽共用容器                               |
| [doc-page](../layouts/doc-page.vue)       | 三個文件頁主動呼叫 `NuxtLayout`，傳入標題、內容卡片設定                         |
| [admin](../layouts/admin.vue)             | 獨立桌面側欄與管理區內容，頁面採 `admin-guard`                                  |
| 自行排版                                  | 首頁自己組裝導覽與反白首屏。OG 圖只需要固定構圖。專案沒有 `layouts/default.vue` |

前四個版型與首頁都宣告 `AppHeader`、`UserMenu`、`AppFooter`、`UserSettingsDialog`。會員頁由 `auth-guard` 保護。`UserPageMobileHeader` 將操作和副標題 Teleport 到 `user-page`，`SubPageAppHeader` 將導覽和手機操作送到 `sub-page`。修改容器 ID 時需要一起檢查兩端。

## 2. 頁面索引

點路由可開啟來源檔。**直接** 計算該檔案宣告的不同自訂元件，**含子層** 再沿引用遞迴去重，兩者都排除外層版型、全站常駐元件與 Nuxt UI。插槽內容歸在寫出標籤的檔案。這些數字可用來估計修改範圍，不能推算載入時間或 DOM 數量。

### 產品頁面

| 路由與原始檔                                                                 | 用途                | 版型        | 初次請求 | 直接 | 含子層 |
| ---------------------------------------------------------------------------- | ------------------- | ----------- | -------- | ---: | -----: |
| [/gears](../pages/gears.vue)                                                 | 裝備庫              | user-page   | SPA      |   13 |     42 |
| [/trips](../pages/trips.vue)                                                 | 我的行程            | user-page   | SPA      |    8 |     20 |
| [/menu](../pages/menu.vue)                                                   | 行動版選單          | user-page   | SPA      |    4 |      8 |
| [/archived-gears](../pages/archived-gears.vue)                               | 封存裝備            | sub-page    | SPA      |    9 |     32 |
| [/gears-editor](../pages/gears-editor.vue)                                   | 批次編輯裝備        | sub-page    | SPA      |    4 |     13 |
| [/import-gears-from-lighterpack](../pages/import-gears-from-lighterpack.vue) | 從 LighterPack 匯入 | sub-page    | SPA      |    4 |     26 |
| [/import-gears-from-csv](../pages/import-gears-from-csv.vue)                 | 從 CSV 匯入         | sub-page    | SPA      |      |        |
| [/trip/:id](../pages/trip/[id]/index.vue)                                    | 行程詳情與編輯      | sub-page    | SPA      |   21 |     52 |
| [/trip/:id/packing](../pages/trip/[id]/packing.vue)                          | 打包清單            | sub-page    | SPA      |    6 |     16 |
| [/public-trips](../pages/public-trips.vue)                                   | 公開行程列表        | public-page | SPA      |    3 |      7 |
| [/trip-share/:id](../pages/trip-share/[id].vue)                              | 公開分享頁          | public-page | SSR      |    9 |     30 |
| [/privacy/:locale?](../pages/privacy/[[locale]].vue)                         | 隱私權政策          | doc-page    | SSR      |    1 |      1 |
| [/release-notes](../pages/release-notes.vue)                                 | 版本紀錄            | doc-page    | SSR      |    1 |      1 |
| [/terms/:locale?](../pages/terms/[[locale]].vue)                             | 服務條款            | doc-page    | SSR      |    1 |      1 |
| [/](../pages/index.vue)                                                      | 品牌首頁            | 自行排版    | SSR      |   13 |     27 |
| [/trip-og-image/:id](../pages/trip-og-image/[id].vue)                        | 分享預覽圖          | 自行排版    | SSR      |    2 |      4 |

### 後台與設計預覽

| 路由與原始檔                                             | 用途           | 版型        | 初次請求    | 直接 | 含子層 |
| -------------------------------------------------------- | -------------- | ----------- | ----------- | ---: | -----: |
| [/design-system](../pages/design-system.vue)             | 設計系統       | public-page | SSR（預設） |    4 |     14 |
| [/design-system-gears](../pages/design-system-gears.vue) | 裝備庫互動預覽 | public-page | SSR（預設） |    2 |     24 |
| [/admin](../pages/admin/index.vue)                       | 後台總覽       | admin       | SPA         |    2 |      6 |
| [/admin/admins](../pages/admin/admins.vue)               | 管理員         | admin       | SPA         |    1 |      1 |
| [/admin/users](../pages/admin/users.vue)                 | 使用者統計     | admin       | SPA         |    4 |      5 |
| [/admin/gears](../pages/admin/gears.vue)                 | 裝備統計       | admin       | SPA         |    5 |      6 |
| [/admin/trips](../pages/admin/trips.vue)                 | 行程統計       | admin       | SPA         |    6 |      7 |
| [/admin/trends](../pages/admin/trends.vue)               | 趨勢           | admin       | SPA         |    2 |      3 |
| [/admin/snapshots](../pages/admin/snapshots.vue)         | 歷史快照       | admin       | SPA         |    1 |      5 |

## 3. 三條最值得先看的畫面組合

### 裝備庫、封存與匯入

```mermaid
flowchart TD
  G["裝備庫、設計預覽"] --> X["GearLibrarySections"]
  X --> L["GearCardList"]
  F["封存頁"] --> L
  W["ImportGearsWidget"] --> L
  L -->|"gear-card 插槽"| H["GearCardHorizontal"]
  L -->|"匯入時的插槽"| S["GearCardHorizontalSelectable"]
  S --> H
  H --> N["GearLabel"]
  N --> P["GearPhoto"]
  N --> B["GearNameWithBrand"]
  H -->|"左右資訊插槽"| I["GearInfos"]
  H -->|"預設操作"| M["GearActionsMenuButton"]
  M --> A["MoreActionsMenuButton"]
  A --> D["桌面 UDropdownMenu"]
  A --> T["手機 BottomSheetMenu"]
```

- `GearCardList` 管網格與迴圈。`GearLibrarySections` 將卡片與資訊欄位放進插槽。裝備庫依分類顯示，封存頁依年份顯示。`GearInfos` 動態選出重量、使用次數、價格等欄位。點照片或卡片由 `useGearCardDialog` 開啟全站的裝備詳情。
- LighterPack 匯入使用可勾選卡片。LighterPack 與 CSV 匯入各有獨立頁面，挑選步驟共用 `ImportGearsWidget`；CSV 頁也接受 `.xlsx`（`read-excel-file`，選到 Excel 檔才載入），解析都在 `utils/csv-gears.ts`。行程新增裝備使用 `GearsSelectorDialog`。
- `GearDataTable` 顯示行程裝備，`GearEditDataTable` 負責批次編輯。建議保留兩個互動邊界，優先共用照片、名稱、欄位格式和列樣式。

### 私人行程、公開分享與 OG 圖

`TripPageLayout` 位於 `components/trip/`，是具名插槽容器。私人行程與公開分享都從頁面傳入下列內容。

| 插槽     | 共用                                                           | 私人行程                                                                                                   | 公開分享                   |
| -------- | -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | -------------------------- |
| `header` | `TripDate`、`TripDescription → MarkdownRenderer`               | 手機 `TripHeader`；桌機 `TripDesktopHeader`，可直接編輯（`useTripAutosave`），含照片、封面上傳、分享與操作 | 作者資訊、照片、擁有者操作 |
| `side`   | `TripWeightInfo → WeightBarChart`                              | 另有 `TripPackingCard`                                                                                     | 桌面版建立裝備清單按鈕     |
| `main`   | `TripItemSection` 負責分組與小計，`category-body` 插槽放入表格 | `TripGearSection` 封裝背包與穿戴操作，消耗品由頁面提供                                                     | 唯讀，穿戴清單有資料時顯示 |

`TripList` 也透過插槽共用 `TripCard`，兩個列表各自決定連結、卡片動作與重量來源。OG 圖僅沿用 `TripWeightInfo` 與 `UserAvatar`，不套整張分享頁。

### 打包清單

`TripPackingCard` 是行程詳情上的入口。打包頁以三個 `TripPackingSection` 分別顯示背包、消耗品與穿戴。每個區塊使用 `SectionPanel`、`SectionTitleBar`、`CategoryHeader`、`TripPackingItemRow`。[useTripPacking](../composables/use-trip-packing.ts) 處理勾選狀態、樂觀更新、批次寫入與失敗回復。抽離畫面時應保留這條狀態管理邊界。

## 4. 六階段重構與驗證重點

| 範圍       | 變更與責任分工                                                                                                                                                                                                                                               | 需要保留的行為                                                                                 |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| 裝備       | [useGearUsageCounts](../composables/use-gear-usage-counts.ts) 逐行程建立裝備次數索引。`GearInfos` 只接收數字。分類排序移入 `GearLibrarySections` 的 `computed`，週年清單沿用上層資料，所有 CSV 匯入按鈕共用一個對話框                                        | 同一行程的背包、穿戴有相同 ID 時只計一次。空清單仍可匯入，左右資訊可依情境替換                 |
| 行程       | [useTripItems](../composables/use-trip-items.ts) 組合會員裝備與數量。[useTripSections](../composables/use-trip-sections.ts) 共用分類、重量與圖表資料。[useTripGearActions](../composables/use-trip-gear-actions.ts) 集中選取、移動、單次裝備、數量與刪除操作 | 公開頁與 OG 圖只用分享快照。背包重量不含穿戴。表格依設定順序，圖表維持原始分類順序及消耗品排序 |
| 打包       | `TripPackingSection` 先依物品分組排序，再依勾選狀態計算進度，最後篩選可見列。僅勾選或切換篩選時可沿用排序                                                                                                                                                    | 僅顯示未完成時仍顯示完整分母。各區分開記錄，同一件裝備的數量不影響勾選項目數                   |
| 版型與導覽 | 四個前台版型共用 `.page-sticky-header`。公開版型提供 [捲動狀態](../composables/useScrollDirection.ts) 給分享頁。[裝置資訊](../composables/use-device-meta.ts) 以請求為單位，首屏沿用伺服器結果，hydration 後依瀏覽器尺寸更新                                 | 延續 JS 大螢幕門檻 992px 與手機頁首收合上限 1023px。檢查不同 UA 的連續 SSR 請求與窄視窗桌面    |
| 表單與選單 | `TripTitleAndDateFields` 共用標題、單日與多日欄位，各對話框保留驗證、日期限制與送出流程。桌面和手機共用 [選單分組](../utils/group-menu-items.ts)。`MoreActionsMenuButton` 首次開啟才掛載手機選單，`BottomSheet` 依開啟狀態用 CSS 限制背景捲動                | 檢查初次焦點、複製標題選取、返回按鈕、取消重開、切換選單與關閉動畫                             |
| 設計系統   | `design-system-gears` 與裝備庫共用搜尋列、分類、卡片與資訊欄。預覽使用範例資料與提示訊息。色票取自實際 CSS 變數                                                                                                                                              | 預覽管理操作不寫入使用者裝備。明暗主題切換時標示值應與色票同步                                 |

**已清理的檔案**　移除未連接入口的 `UserMobileMenu`、`WeightDistributionBar`、`LocaleMenuDialog`、`ThemeMenuDialog` 和 `DialogMenu`。兩個舊打包區塊合併，原消耗品區塊由 `TripItemSection` 承接。原有的 120 個元件共移除 8 個、新增 5 個，剩下 117 個。

**可重複驗證的計算**　[次數測試](../tests/unit/gear-usage.test.mjs) 以 500 件裝備、100 筆行程比對新舊算法。每筆含 20 件背包裝備、5 件穿戴裝備，其中 2 件重疊。原本逐卡需要 50,000 次行程檢查。建立一次索引時只需走訪 100 筆行程、合計 2,500 個裝備鍵，去重後累計 2,300 次使用，接著每件裝備查表一次。實際耗時會受清單大小、篩選與快取狀態影響。

**回歸檢查**　執行 `npm run test:unit`、`npm run typecheck`、`NITRO_PRESET=netlify npm run build`。涉及瀏覽器時，另執行 `npm run test:e2e:public` 和 `npm run test:e2e`。[核心流程](../tests/e2e/core-flows.spec.ts) 含分享頁交替裝置與打包篩選、鍵盤操作。只靠靜態引用或 Node 計算耗時，無法判斷實際畫面幀率。

**後續量測**　行程頁仍宣告六個操作對話框。部分表單依賴開啟時的 watcher 初始化，需比較首屏與首次開啟時間、驗證關閉動畫和重新開啟的欄位狀態，再決定是否延後掛載。Sass 仍有元件使用，因此保留與 Tailwind 重疊的基礎色階。

## 5. 全部自訂元件索引

依功能分組，連結指向實際檔案。現有 `components/` 根目錄 87 個、`trip/` 13 個、`home/` 8 個、`admin/` 9 個。分組不代表已搬動檔案。`Home` 與 `Admin` 開頭的名稱包含 Nuxt 自動加上的目錄前綴。

### 全站與導覽（14）

[AppHeader](../components/AppHeader.vue)、[AppFooter](../components/AppFooter.vue)、[UserNavButtons](../components/UserNavButtons.vue)、[UserMenu](../components/UserMenu.vue)、[UserMobileMenuV2](../components/UserMobileMenuV2.vue)、[MobileMenuContent](../components/MobileMenuContent.vue)、[UserPageMobileHeader](../components/UserPageMobileHeader.vue)、[SubPageAppHeader](../components/SubPageAppHeader.vue)、[UserAvatar](../components/UserAvatar.vue)、[UserLabel](../components/UserLabel.vue)、[UserSettingsDialog](../components/UserSettingsDialog.vue)、[LocaleMenuBottomSheet](../components/LocaleMenuBottomSheet.vue)、[ThemeMenuBottomSheet](../components/ThemeMenuBottomSheet.vue)、[PwaInstallSheet](../components/PwaInstallSheet.vue)

### 選單與狀態（9）

[AppConfirmDialog](../components/AppConfirmDialog.vue)、[BottomSheet](../components/BottomSheet.vue)、[BottomSheetMenu](../components/BottomSheetMenu.vue)、[MoreActionsMenuButton](../components/MoreActionsMenuButton.vue)、[OfflineBanner](../components/OfflineBanner.vue)、[StatusChip](../components/StatusChip.vue)、[AppStatusChip](../components/AppStatusChip.vue)、[OfflineEmptyState](../components/OfflineEmptyState.vue)、[PageLoading](../components/PageLoading.vue)、[EmptyState](../components/EmptyState.vue)、[HintInfo](../components/HintInfo.vue)

### 版面與文字（10）

[Panel](../components/Panel.vue)、[SectionPanel](../components/SectionPanel.vue)、[SectionTitleBar](../components/SectionTitleBar.vue)、[TapePanel](../components/TapePanel.vue)、[ActionButtonsGroup](../components/ActionButtonsGroup.vue)、[DashedLine](../components/DashedLine.vue)、[HorizontalLine](../components/HorizontalLine.vue)、[VerticalSeparatorLine](../components/VerticalSeparatorLine.vue)、[InlineText](../components/InlineText.vue)、[MarkdownRenderer](../components/MarkdownRenderer.vue)

### 表單與上傳（8）

[FormField](../components/FormField.vue)、[SearchTextInput](../components/SearchTextInput.vue)、[InputWithButton](../components/InputWithButton.vue)、[SegmentedSelect](../components/SegmentedSelect.vue)、[DatePickerInput](../components/DatePickerInput.vue)、[WeightUnitAddon](../components/WeightUnitAddon.vue)、[ImageUploadBox](../components/ImageUploadBox.vue)、[ImageUploadButton](../components/ImageUploadButton.vue)、[FileUploadDropZone](../components/FileUploadDropZone.vue)

### 分類與重量（7）

[CategoryHeader](../components/CategoryHeader.vue)、[CategoryLabel](../components/CategoryLabel.vue)、[CategoryAvatar](../components/CategoryAvatar.vue)、[GearCategoryAvatar](../components/GearCategoryAvatar.vue)、[ConsumableCategoryAvatar](../components/ConsumableCategoryAvatar.vue)、[GearWeightTag](../components/GearWeightTag.vue)、[WeightBarChart](../components/WeightBarChart.vue)

### 裝備卡片與資訊（18）

[GearLibrarySections](../components/GearLibrarySections.vue)、[GearLibraryToolbar](../components/GearLibraryToolbar.vue)、[GearCardList](../components/GearCardList.vue)、[GearCardHorizontal](../components/GearCardHorizontal.vue)、[GearCardHorizontalSelectable](../components/GearCardHorizontalSelectable.vue)、[GearCardHorizontalSkeleton](../components/GearCardHorizontalSkeleton.vue)、[AnniversaryGearList](../components/AnniversaryGearList.vue)、[AnniversaryGearCard](../components/AnniversaryGearCard.vue)、[GearCardDialog](../components/GearCardDialog.vue)、[GearNum](../components/GearNum.vue)、[GearLabel](../components/GearLabel.vue)、[GearPhoto](../components/GearPhoto.vue)、[GearNameWithBrand](../components/GearNameWithBrand.vue)、[GearInfos](../components/GearInfos.vue)、[GearUsedCountInfo](../components/GearUsedCountInfo.vue)、[GearAgeInfo](../components/GearAgeInfo.vue)、[ArchivedGearTag](../components/ArchivedGearTag.vue)、[NotInGearsIcon](../components/NotInGearsIcon.vue)

### 裝備與消耗品操作（12）

[GearActionsMenuButton](../components/GearActionsMenuButton.vue)、[GearDataTable](../components/GearDataTable.vue)、[GearEditDataTable](../components/GearEditDataTable.vue)、[GearsSelectorDialog](../components/GearsSelectorDialog.vue)、[GearPhotoEditable](../components/GearPhotoEditable.vue)、[GearBrandDropdown](../components/GearBrandDropdown.vue)、[GearPanel](../components/gear/GearPanel.vue)、[GearArchiveDialog](../components/GearArchiveDialog.vue)、[ConsumableDataTable](../components/ConsumableDataTable.vue)、[ConsumablePanel](../components/ConsumablePanel.vue)

### 匯入（3）

[ImportGearsButton](../components/ImportGearsButton.vue)、[ImportCategoriesSuggestion](../components/ImportCategoriesSuggestion.vue)、[ImportNotes](../components/ImportNotes.vue)、[ImportGearsWidget](../components/ImportGearsWidget.vue)

### 行程列表與表單（8）

[TripTitleAndDateFields](../components/TripTitleAndDateFields.vue)、[TripDateFields](../components/TripDateFields.vue)、[TripList](../components/TripList.vue)、[TripCard](../components/TripCard.vue)、[TripCardSkeleton](../components/TripCardSkeleton.vue)、[TripInfoEditorDialog](../components/TripInfoEditorDialog.vue)、[TripInfoFields](../components/TripInfoFields.vue)、[TripCloneDialog](../components/TripCloneDialog.vue)

### 行程詳情與分享（13）

[TripItemSection](../components/trip/TripItemSection.vue)、[TripPageLayout](../components/trip/TripPageLayout.vue)、[TripHeader](../components/trip/TripHeader.vue)、[TripDesktopHeader](../components/trip/TripDesktopHeader.vue)、[TripCoverActions](../components/trip/TripCoverActions.vue)、[TripShareDialog](../components/trip/TripShareDialog.vue)、[TripDate](../components/trip/TripDate.vue)、[TripDescription](../components/trip/TripDescription.vue)、[TripWeightInfo](../components/trip/TripWeightInfo.vue)、[TripGearSection](../components/trip/TripGearSection.vue)、[TripShareButton](../components/trip/TripShareButton.vue)、[TripShareContent](../components/trip/TripShareContent.vue)、[TripShareOwnerLabel](../components/trip/TripShareOwnerLabel.vue)

### 打包清單（3）

[TripPackingSection](../components/trip/TripPackingSection.vue)、[TripPackingCard](../components/trip/TripPackingCard.vue)、[TripPackingItemRow](../components/trip/TripPackingItemRow.vue)

### 首頁（8）

[HomeHero](../components/home/Hero.vue)、[HomeCtaButton](../components/home/CtaButton.vue)、[HomeBrandIconSection](../components/home/BrandIconSection.vue)、[HomeAllDevicesPreview](../components/home/AllDevicesPreview.vue)、[HomeKeyFeature](../components/home/KeyFeature.vue)、[HomeKeyFeaturePreview](../components/home/KeyFeaturePreview.vue)、[HomeTriangleLine](../components/home/TriangleLine.vue)、[HomeTriangleConnectLine](../components/home/TriangleConnectLine.vue)

### 管理後台（9）

[AdminStatsState](../components/admin/StatsState.vue)、[AdminOverview](../components/admin/Overview.vue)、[AdminKpiCard](../components/admin/KpiCard.vue)、[AdminCard](../components/admin/Card.vue)、[AdminViewGrowth](../components/admin/ViewGrowth.vue)、[AdminRankTable](../components/admin/RankTable.vue)、[AdminBarChart](../components/admin/BarChart.vue)、[AdminLineChart](../components/admin/LineChart.vue)、[AdminBaseChart](../components/admin/BaseChart.vue)

## 6. 影響畫面的其他檔案

| 層級     | 入口與用途                                                                                                                                                                                                                                                                                                         |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 框架     | [package.json](../package.json)、[nuxt.config.ts](../nuxt.config.ts) 確認 Nuxt 4、Nuxt UI 4、Tailwind CSS 4、混合 SSR/SPA 與載入順序。舊版指南的 PrimeVue 描述已落後於現況                                                                                                                                         |
| 設計系統 | [app.config.ts](../app.config.ts) 定義 Nuxt UI 預設、圖示、尺寸和變體。[tailwind.css](../assets/css/tailwind.css)、[eg-custom.scss](../assets/theme/eg-custom.scss)、[色票](../assets/theme/_eg-colors.scss)、[斷點](../assets/theme/_breakpoints.scss) 定義色階、語意色、容器與斷點。部分基礎色票重複定義         |
| 互動     | [頁面轉場](../plugins/page-transitions.client.ts)、[PWA 手勢](../plugins/pwa-gestures.client.ts)、[Android 返回鍵](../plugins/android-back.client.ts)、[置頂判斷](../plugins/sticky-near-top.ts)、[鍵盤與可視區](../composables/use-keyboard-viewport.ts)、[分頁捲動位置](../composables/use-tab-scroll-memory.ts) |
| 全站狀態 | [確認視窗](../composables/use-confirm-dialog.ts)、[裝備詳情](../composables/use-gear-card-dialog.ts)、[使用者設定](../composables/use-user-settings-dialog.ts)、[連線狀態](../composables/use-network-status.ts)                                                                                                   |

**盤點方法**　以 Git 追蹤的 Vue 檔、Vue SFC 模板語法樹、Nuxt 產生的元件名稱、路由設定、手動版型引用及 `GearInfos` 動態元件對照。每條路徑包含所有條件分支，可達不代表同時掛載。檔案與引用數是這次版本的快照，重構後需重新核對。
