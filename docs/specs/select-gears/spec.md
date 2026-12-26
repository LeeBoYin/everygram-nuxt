# 從裝備庫加入行程 Spec

> 這份 Spec 在功能完成後補寫（2026-12-26），依據 roadmap、決策紀錄、PR 與 `develop` 的程式整理。原因只寫當時留下的紀錄；找不到的標「未記錄」，推斷的標「推測」。「細節規則」多半搬自 roadmap 的定案內容，裡面的「一、2」等編號指原本 roadmap 的章節；沒有逐條和程式比對，不一致時以程式為準。

| 項目     | 內容                                                                                                    |
| -------- | ------------------------------------------------------------------------------------------------------- |
| 狀態     | 已併入 `master`（[PR 168](https://github.com/LeeBoYin/everygram-nuxt/pull/168)，2026-12-26）            |
| 範圍     | 行程頁的「從裝備庫加入」（背負裝備與身上穿著）                                                          |
| 設計稿   | Figma，尚未整理，完成後在這裡補上連結                                                                   |
| 設計規範 | 共用的顏色與元件樣式以 [design system](../../../pages/design-system.vue)（網站的 `/design-system`）為準 |
| PR       | [123](https://github.com/LeeBoYin/everygram-nuxt/pull/123)                                              |

## 1. 需求

**要解決的問題**：所有分類都能放進「身上穿著」後清單變長，只能搜尋不好找。

**使用者可以做什麼**

- 用分類按鈕多選篩選，系統記住上次的選擇。
- 用卡片挑選，一次選整個分類或全部。

## 2. 決策與理由

| 日期  | 決定                                                                                                                      | 為什麼                                                       | 沒選的做法                        | 決定者  |
| ----- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | --------------------------------- | ------- |
| 12/25 | 裝備庫、編輯裝備和「從裝備庫加入」的搜尋也忽略變音符號（a 找得到 ä）                                                      | 和照片標註的搜尋一致（推測）                                 | 只改照片標註的搜尋                | Peizhen |
| 12/25 | 只有「身上穿著」記得上次的分類篩選，「背負裝備」每次打開都不篩選                                                          | 背負裝備每次要選的類別不固定，記住反而要先清除篩選           | 兩邊都記住                        | Peizhen |
| 12/24 | 已選取的卡片和分類按鈕用同一種樣式：淡淡的分類色底加分類色框線，名稱加粗，沒選的用一般字重                                | 粗框一多就很亂；手機沒有框線會和背景融在一起                 | 品牌色粗框；白底加淡陰影          | Peizhen |
| 12/24 | 改成大視窗、手機滿版蓋板；清單改用新的小卡片（小照片、品牌、名稱、重量），勾勾滑過才出現                                  | 分類按鈕盡量不換行；原本的卡片空白太多                       | 維持表格列表；直接用裝備庫的卡片  | Peizhen |
| 12/24 | 底部放「全選」，點分類圖示可選整個分類，只選目前列出的裝備                                                                | 用文字搜尋後可以一次全選                                     |                                   | Peizhen |
| 12/23 | 加上可多選的分類篩選並記住選擇（記住的範圍 12/25 有改）；所有分類都能放進「身上穿著」。從原本較後面的項目提前到 2c 一起做 | 開放所有分類後清單變長，需要篩選；登山杖、頭燈也可能算在身上 | 只能搜尋；身上穿著只限衣著等 4 類 | Peizhen |

## 3. User flow

```mermaid
flowchart TD
    A[行程頁按從裝備庫加入] --> B[選裝備畫面]
    B -->|篩選分類或搜尋| B
    B -->|勾選裝備、分類或全選| C[按加入]
    B -->|取消| D[回到行程頁]
    C --> D
```

## 4. 畫面

以下是本機用測試資料截的實際畫面。

**桌機：挑選裝備**

<img src="images/d-select.webp" width="800" alt="桌機：挑選裝備">

**手機：挑選裝備**

<img src="images/m-select.webp" width="300" alt="手機：挑選裝備">

## 5. 細節規則

**行程「從裝備庫加入」的篩選**

> 2026-12-23 由「二、1.2 行程裝備加入流程改善」移到 2c 一起做：所有分類都能放進「身上穿著」後清單會變長，需要篩選。現況只能搜尋，每次打開都會清空。

| #   | 項目         | 定案內容                                                                                                                                                                                                                                                 | 備註 / 理由                                                                                                                        |
| --- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| 25  | 篩選方式     | 搜尋列下方放一排**分類按鈕，可以多選**，都沒選則顯示全部；使用自訂分類的名稱、圖示與排序。**只列出有裝備的分類**；如果記住的分類後來沒有裝備了，按鈕仍會顯示，才能取消選取。<br>**桌機**：放不下時換行。<br>**手機**：左右滑動，還有內容的一側以漸層淡出 | 沒有裝備的分類選了也是空的                                                                                                         |
| 26  | 記住篩選     | **記住上次選的分類，換行程也沿用；搜尋文字不記**。<br>**分開記住**：「背負裝備」與「身上穿著」各記各的，電腦與手機也各自記住。<br>**避免誤會**：打開時就看得到哪些分類已選取，旁邊有「清除」；沒有符合的裝備時，也提供「清除篩選」                       | 搜尋通常是找某一件裝備，下次沿用反而礙事。背負與穿著常看的分類不同，共用就得一直切換。提供「清除」是避免忘了篩選過，以為裝備不見了 |
| 27  | 已勾選的裝備 | 切換篩選後仍保持勾選，底部件數與總重量照算                                                                                                                                                                                                               |                                                                                                                                    |
| 28  | 刪除的分類   | 分類刪除後，自動從記住的篩選中移除                                                                                                                                                                                                                       |                                                                                                                                    |

**行程「從裝備庫加入」的畫面（2026-12-24 定案）**

可切換電腦與手機、直接操作；資料是示範用。畫面為示意，細節以下方定案內容為準。[在新分頁開啟](../../plans/prototypes/2c-select-gears.html)。

<iframe src="../../plans/prototypes/2c-select-gears.html" title="從裝備庫加入 示意圖" style="display: block; width: 100%; height: 760px; border: 1px solid #dedfd8; border-radius: 10px"></iframe>

| 項目       | 定案內容                                                                                                                                                                                                                 | 備註 / 理由                                  |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------- |
| 形式       | 桌機為寬約 1200 的 Dialog，高度接近滿版；手機為**滿版蓋板**，左上「取消」、右上「加入」                                                                                                                                  | 讓分類按鈕儘量排成一行；大螢幕整個滿版會太寬 |
| 清單       | **改用小尺寸的裝備卡片**，依分類分段；桌機一排 3 張（視窗較窄時 2 張），手機一排 1 張。正方形照片與三行文字同高：品牌、名稱、重量，不顯示描述                                                                            | 表格列表在大畫面不好看；裝備庫的卡片留白太多 |
| 選取的顏色 | **已選取的卡片與分類按鈕用同一種樣式**：底色為 13% 的分類色，框線為 80% 的分類色，名稱加粗。卡片右上角的圓形勾勾為分類色                                                                                                 | 手機頁面是淺灰底，沒有框線會和背景混在一起   |
| 卡片狀態   | **未選取**：白底、名稱為一般字重；桌機滑過時右上角出現淡灰色圓形勾勾。<br>**已選取**：如上，勾勾固定顯示。<br>**已在行程中**：變淡、底色半透明，標示「已加入」，不能點                                                   | 平常不顯示勾選框，畫面較簡潔                 |
| 底部列     | 「全選（件數）」、已選取的件數與總重量                                                                                                                                                                                   |                                              |
| 全選       | 底部的文字按鈕，以及**每個分類的圖示與名稱**：平常為分類色的外框與圖示，滑過時變成勾勾，點了就選取整個分類，全部選取後填滿分類色。**只選目前列出的裝備**，不含已在行程中的；都選了則變成「取消全選」，也只取消列出的裝備 | 方便搜尋後一次全選                           |

**給實作的技術備忘**

- **資料存放**：個人分類清單建議存在 `userMeta`；沒改過分類的使用者不用寫入，沿用預設。既有 11 個分類 ID（10 個預設＋未分類 `others`）不變，不需搬移舊裝備資料。預設分類只在改名後才存名稱，才能繼續跟著語言翻譯。
- **規則**：`firestore.rules` 的 `category` 目前只接受固定的 11 個值，需放寬為可接受自訂 ID；分類清單本身也要驗證數量、名稱長度、顏色與圖示。規則只從 `master` 部署，需安排上線順序。
- **公開行程**：`tripShare` 需加入該行程用到的分類設定（ID、名稱、圖示、顏色、順序）。分類變更後要重新發布該使用者的公開行程，並合併短時間內的多次修改；社群預覽圖的重新產生條件也要納入分類名稱與顏色。
- **找不到的分類**：任何地方遇到已刪除或不認得的分類 ID，一律當作「未分類」，不能讓頁面出錯。目前多處直接以固定清單查圖示與顏色，需逐一改掉。
- **刪除與還原**：移動裝備（`gear`、`userGears`）與刪除分類（`userMeta`）放在同一個 transaction，全部成功或全部不變，上限 100 件。裝備的 `updated` 不晚於 `gearCategories.updated` 時，不各自觸發公開行程更新，由 `onUserMetaWritten` 等 10 秒後統一更新一次。
- **自訂 ID**：`c_` 加 20 碼英數字。
- **移除穿著限制**：`WEARABLE_GEAR_CATEGORY_KEYS` 用於裝備選單、新增裝備與選擇裝備三處，「你還沒有任何可穿著裝備」的空白提示也要一併處理。
- **LighterPack 建議說明**：在 `pages/import-gears-from-lighterpack.vue` 的表單卡片內（`INFO_IMPORT_LIGHTERPACK_CATEGORIES`、`INFO_IMPORT_LIGHTERPACK_CATEGORIES_DESC`），下方 info 區塊為 `INFO_IMPORT_LIGHTERPACK_GEARS_DESC`，四種語言都有。
- **LighterPack 挑選裝備**：與填連結同一頁，網址加上 `?step=select`，畫面為 `components/ImportGearsWidget.vue`。欄位內的按鈕為共用元件 `components/InputWithButton.vue`（設計系統「合併排版」）。
- **匯入與匯出**：LighterPack 匯入的 AI 歸類改用使用者自己的分類，無法對應時歸入「未分類」；CSV 匯入用分類名稱比對；匯出時分類欄寫名稱，匯出與匯回的規則見「優先穿插：匯出功能」。
- **管理後台**：裝備的類別圖表把所有使用者的自訂分類併成一筆「自訂分類」，預設分類照舊分開。
- **新增的 4 色**：`#3F8580`（深青）、`#BD5C45`（磚紅）、`#8E64A8`（紫）、`#87792F`（橄欖金）。
- **圖示**：網站只打包有用到的圖示，74 個需靜態列入（Material Symbols Light）：`backpack-outline`、`apparel-outline`、`camping-outline`、`airline-seat-flat-outline`、`devices-other-outline`、`photo-camera-outline`、`skillet-outline`、`water-bottle-outline`、`hardware-outline`、`atr`、`hiking`、`landscape-outline`、`forest-outline`、`downhill-skiing`、`mountain-flag-outline`、`snowshoeing`、`ac-unit`、`nordic-walking`、`signpost-outline`、`ramen-dining-outline`、`flatware`、`nights-stay-outline`、`bug-report-outline`、`phishing`、`directions-bike-outline`、`pets`、`sunny-outline`、`rainy-outline`、`umbrella-outline`、`flashlight-on-outline`、`battery-charging-full`、`headphones-outline`、`watch-outline`、`explore-outline`、`map-outline`、`medical-services-outline`、`coffee-outline`、`local-fire-department-outline`、`outdoor-grill-outline`、`steps-outline`、`checkroom`、`key-outline`、`luggage`、`handyman-outline`、`radio-outline`、`eyeglasses-outline`、`table-restaurant-outline`、`soap-outline`、`menu-book-outline`、`restaurant`、`rice-bowl-outline`、`bakery-dining-outline`、`egg-outline`、`nutrition-outline`、`set-meal-outline`、`kebab-dining-outline`、`soup-kitchen-outline`、`cookie-outline`、`icecream-outline`、`water-drop-outline`、`local-drink-outline`、`emoji-food-beverage-outline`、`sports-bar-outline`、`wine-bar-outline`、`propane-tank-outline`、`candle-outline`、`health-and-beauty-outline`、`clean-hands-outline`、`dentistry-outline`、`laundry-outline`、`pest-control`、`pill-outline`、`healing-outline`、`medical-mask-outline`。

<details>
<summary>變更紀錄：2c 原規劃與變更原因</summary>

| 項目     | 原規劃                                         | 改為                         | 變更原因                                                   |
| -------- | ---------------------------------------------- | ---------------------------- | ---------------------------------------------------------- |
| 數量上限 | 約 20～30 個                                   | **14 個，不含未分類**        | 讓每個分類都有自己的顏色                                   |
| 未分類   | 列為預設分類之一，不可刪除                     | **不顯示在管理分類中**       | 避免使用者覺得多了一個刪不掉的分類                         |
| 刪除分類 | 裝備一律移到「未分類」                         | **由使用者選擇移到哪個分類** | 不用事後重新分類                                           |
| 顏色     | 約 12～16 色，未提到能否重複                   | **14 色，不重複，可互換**    | 避免使用者選到一樣的顏色                                   |
| 圖示     | 精選圖示庫，另可輸入 Material Symbols 圖示名稱 | **只用 74 個精選圖示**       | 網站現在只打包有用到的圖示，無法直接顯示任意名稱；不夠再補 |
| 刪除上限 | 未規劃                                         | **100 件**（2026-12-24）     | 移動裝備與刪除分類要一次完成，不會只做一半                 |
| 身上穿著 | 未規劃（沿用 4 類限制）                        | **全部分類開放**             | 系統無法判斷自訂分類能不能穿，原限制也會擋到登山杖等裝備   |

</details>

## 6. 技術規格

- 記住的篩選條件存在瀏覽器，背負與穿著、電腦與手機分開記。

**主要檔案**

- [`components/GearsSelectorDialog.vue`](../../../components/GearsSelectorDialog.vue)
- [`components/GearCardHorizontalSelectable.vue`](../../../components/GearCardHorizontalSelectable.vue)
- [`composables/use-gear-category-filter.ts`](../../../composables/use-gear-category-filter.ts)
- [`composables/use-trip-gear-actions.ts`](../../../composables/use-trip-gear-actions.ts)

## 7. 驗收

- [ ] 沒有裝備的分類不列出（已記住的除外）。
- [ ] 已在行程中的裝備不能再選。
- [ ] 切換篩選後，已勾選的裝備保持勾選。
- [ ] 清除篩選的入口在沒有結果時也看得到。

## 8. 變更紀錄

| 日期       | 內容          |
| ---------- | ------------- |
| 2026-12-26 | 補寫這份 Spec |
