# 打包確認清單 Spec

> 這份 Spec 在功能完成後補寫（2026-12-26），依據 Roadmap（現在的 [PRD](../../prd.md)）、決策紀錄、PR 與 `develop` 的程式整理。原因只寫當時留下的紀錄；找不到的標「未記錄」，推斷的標「推測」。

| 項目     | 內容                                                                                                               |
| -------- | ------------------------------------------------------------------------------------------------------------------ |
| 狀態     | 已上線（[PR 58](https://github.com/LeeBoYin/everygram-nuxt/pull/58)，2026-12-12）                                  |
| 範圍     | `/trip/[id]/packing` 與行程頁的入口                                                                                |
| 設計稿   | Figma，尚未整理，完成後在這裡補上連結                                                                              |
| 設計規範 | 共用的顏色與元件樣式以 [design system](../../../pages/design-system.vue)（網站的 `/design-system`）為準            |
| PR       | [58](https://github.com/LeeBoYin/everygram-nuxt/pull/58)、[92](https://github.com/LeeBoYin/everygram-nuxt/pull/92) |

## 1. 需求

**要解決的問題**：規劃完行程後，出發前需要逐項確認有沒有帶。

**使用者可以做什麼**

- 逐項勾選裝備、消耗品與穿戴裝備，可只看未打包。
- 不同裝置看到同樣的進度。

## 2. 決策與理由

| 日期  | 決定                               | 為什麼                   | 沒選的做法 | 決定者  |
| ----- | ---------------------------------- | ------------------------ | ---------- | ------- |
| 12/22 | 行程頁的打包清單入口統一成簡潔樣式 | 不同行程的入口長得不一樣 |            | Peizhen |

## 3. User flow

```mermaid
flowchart TD
    A[行程頁的打包清單入口] --> B[打包確認頁]
    B -->|勾選| C[進度更新並同步]
    C -->|全部完成| D[顯示 100%]
    B -->|全部重置| E[確認後清除]
```

## 4. 畫面

以下是本機用測試資料截的實際畫面。

**桌機：打包確認清單**

<img src="images/d-packing.webp" width="800" alt="桌機：打包確認清單">

**手機：打包確認清單**

<img src="images/m-packing.webp" width="300" alt="手機：打包確認清單">

## 5. 細節規則

- 行程沒有裝備和消耗品時不顯示入口。
- 入口是一張卡片，有三種狀態：尚未開始、進行中（顯示已打包幾項）、全部完成。
- 打包進度是私人資料，不影響公開頁，也不更新行程的修改時間。
- 「重置」會先確認，再清除全部勾選。

## 6. 技術規格

- 存在 `trip/{tripId}` 的 `packing` 欄位（PR 58），寫入前稍等一下合併多次勾選。

**主要檔案**

- [`pages/trip/[id]/packing.vue`](../../../pages/trip/[id]/packing.vue)
- [`composables/use-trip-packing.ts`](../../../composables/use-trip-packing.ts)
- [`utils/trip-packing.ts`](../../../utils/trip-packing.ts)
- [`components/trip/TripPackingCard.vue`](../../../components/trip/TripPackingCard.vue)
- [`components/trip/TripPackingSection.vue`](../../../components/trip/TripPackingSection.vue)

## 7. 驗收

- [ ] 勾選後重新整理仍保留。
- [ ] 複製行程不帶打包進度。

## 8. 變更紀錄

| 日期       | 內容                                        |
| ---------- | ------------------------------------------- |
| 2026-12-12 | 上線（PR 58）                               |
| 2026-12-21 | 入口改成卡片加三種狀態，打包頁簡化（PR 92） |
| 2026-12-26 | 補寫這份 Spec                               |
