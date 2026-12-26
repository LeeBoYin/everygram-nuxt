# 管理後台 Spec

> 這份 Spec 在功能完成後補寫（2026-12-26），依據 Roadmap（現在的 [PRD](../../prd.md)）、決策紀錄、PR 與 `develop` 的程式整理。原因只寫當時留下的紀錄；找不到的標「未記錄」，推斷的標「推測」。

| 項目     | 內容                                                                                                    |
| -------- | ------------------------------------------------------------------------------------------------------- |
| 狀態     | 已實作（P1–P3）                                                                                         |
| 範圍     | `/admin` 的使用狀況、趨勢、歷史與管理者管理                                                             |
| 設計稿   | Figma，尚未整理，完成後在這裡補上連結                                                                   |
| 設計規範 | 共用的顏色與元件樣式以 [design system](../../../pages/design-system.vue)（網站的 `/design-system`）為準 |
| PR       | 未記錄                                                                                                  |

## 1. 需求

**要解決的問題**：取代直接進 Firebase console 看資料。

**使用者可以做什麼**

- （管理者）看使用者、裝備、行程的統計與趨勢。
- （owner）新增或移除管理者。

**不做的事**

| 項目               | 原因                               |
| ------------------ | ---------------------------------- |
| 手機版排版、多語言 | 只有管理者用，只做桌面版與繁體中文 |

## 2. 決策與理由

決策與理由在[實作規格](./implementation.md)的「已確認的決策」。

## 3. User flow

```mermaid
flowchart TD
    A[登入] --> B{有管理者權限？}
    B -->|否| C[無法進入]
    B -->|是| D[概覽、趨勢、歷史、事件、效能]
    B -->|owner| E[管理者管理]
```

## 4. 畫面

後台需要管理者權限與統計資料，這次沒有截圖。

## 5. 細節規則

資料模型、統計口徑、頁面與驗收在[實作規格](./implementation.md)。

## 6. 技術規格

**主要檔案**

- [`layouts/admin.vue`](../../../layouts/admin.vue)
- [`pages/admin/index.vue`](../../../pages/admin/index.vue)
- [`functions/src/admin/compute-stats.ts`](../../../functions/src/admin/compute-stats.ts)
- [`functions/src/admin/set-admin-role.ts`](../../../functions/src/admin/set-admin-role.ts)

## 7. 驗收

- [ ] 沒有權限的帳號進不去。
- [ ] 每月自動存一份快照。

## 8. 變更紀錄

| 日期       | 內容          |
| ---------- | ------------- |
| 2026-12-26 | 補寫這份 Spec |
