# 複製行程 Spec

> 這份 Spec 在功能完成後補寫（2026-12-26），依據 roadmap、決策紀錄、PR 與 `develop` 的程式整理。原因只寫當時留下的紀錄；找不到的標「未記錄」，推斷的標「推測」。「細節規則」多半搬自 roadmap 的定案內容，裡面的「一、2」等編號指原本 roadmap 的章節；沒有逐條和程式比對，不一致時以程式為準。

| 項目     | 內容                                                                                                    |
| -------- | ------------------------------------------------------------------------------------------------------- |
| 狀態     | 已上線（[PR 93](https://github.com/LeeBoYin/everygram-nuxt/pull/93)，2026-12-22）                       |
| 範圍     | 行程列表與行程頁的「複製行程」                                                                          |
| 設計稿   | Figma，尚未整理，完成後在這裡補上連結                                                                   |
| 設計規範 | 共用的顏色與元件樣式以 [design system](../../../pages/design-system.vue)（網站的 `/design-system`）為準 |
| PR       | [56](https://github.com/LeeBoYin/everygram-nuxt/pull/56)                                                |

## 1. 需求

**要解決的問題**：讓使用者用既有行程的裝備清單當新行程的起點。

**使用者可以做什麼**

- 選擇要複製背負裝備、身上穿著、消耗品、描述。
- 改標題與日期。

## 2. 決策與理由

沒有留下決策紀錄（未記錄）。以下規則來自 PR 56 的說明。

## 3. User flow

```mermaid
flowchart TD
    A[行程選單：複製行程] --> B[填名稱與日期、勾選內容]
    B -->|複製| C[建立新行程並打開]
    B -->|取消| D[回到原頁]
```

## 4. 畫面

以下是本機用測試資料截的實際畫面。

**桌機：複製行程**

<img src="images/d-clone.webp" width="800" alt="桌機：複製行程">

## 5. 細節規則

- 預設標題是原標題加「(複製)」，最長 100 字。
- 不在裝備庫中的裝備不複製（避免在新行程刪掉時影響原行程）。
- 已封存裝備預設不複製，可以勾選。
- 不複製公開狀態與封面。

## 6. 技術規格

**主要檔案**

- [`components/TripCloneDialog.vue`](../../../components/TripCloneDialog.vue)
- [`composables/use-clone-trip.ts`](../../../composables/use-clone-trip.ts)
- [`utils/trip-clone.ts`](../../../utils/trip-clone.ts)
- [`tests/unit/trip-clone.test.mjs`](../../../tests/unit/trip-clone.test.mjs)

## 7. 驗收

- [ ] 複製出的行程和原行程互不影響。
- [ ] 日期已過的原行程，新行程日期留白。

## 8. 變更紀錄

| 日期       | 內容          |
| ---------- | ------------- |
| 2026-12-26 | 補寫這份 Spec |
