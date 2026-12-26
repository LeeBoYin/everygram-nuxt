# UI 風格改版：原始設計

> 原文搬自 Roadmap（2026-12-26），保留當時的規劃與理由，內容可能已經改變。目前的做法以 [Spec](./spec.md) 為準。

## 開發順序與技術遷移原則

1. **先完成產品規劃，再進行視覺改版與新功能開發**：持續將 Roadmap 各項功能的互動與規格討論定案，並作為後續開發依據。
2. **技術遷移、UI 改版與新功能的推進順序**（已確認採三步節奏，避免重複工）：
    - **Step 1 — UI 框架遷移（Tailwind CSS 4 + Nuxt UI）** ✅ 已完成：
        - 原「PrimeFlex + PrimeVue 3 → Tailwind CSS 4 + PrimeVue 4/5」路線已更新：Stage 2 先完成 PrimeFlex → Tailwind CSS 4，接著經評估改採 **Nuxt UI（底層 Reka UI + Tailwind CSS 4）** 取代 PrimeVue（`develop` 分支已推進完成基礎遷移）。
        - **設計優勢**：Nuxt UI 原生偏向現代消費級工具風格（類 Notion / Flighty），內建右側 Slideover 抽屜、手機底部 Drawer、搜尋式下拉選單與 Dark Mode，執行 Visual Redesign 時不受企業後台型元件庫樣式束縛，設計自由度更高。
    - **Step 2 — 全站 Design Tokens 風格定調（輕量全站換膚）** ✅ 已完成：在新功能開發前，透過 Tailwind CSS 4 + Nuxt UI 主題設定統一全站色票、字級、圓角、陰影與基礎元件樣式，讓後續所有新功能從第一天即為新版視覺風格。
    - **Step 3 — 開發新功能並漸進完成各頁面版型改版**：不需先將所有舊頁面逐頁重排才開新功能，而是隨核心功能開發同步改版對應頁面（如做「行程多圖＋頁頭 Banner 改版」時一併改版行程頁與公開行程頁的照片；做「裝備資料頁／願望清單／自訂分類」時一併改版裝備清單頁），最後再補齊其餘未動到的頁面（如首頁、行程列表頁）。
3. **實作與文件同步**：未來各功能進入開發前，應以本文件的定案內容與 `docs/plans/tech-stack-upgrade.md` 的架構規範為基準，另行產出細部實作規格（資料模型、Firestore Rules、Storage 規則與元件拆分）。

## ✅ 已完成：UI 風格改版（Visual Redesign）

- **狀態**：已於 `design/ui-style` 分支完成。
- **後續原則**：後續新功能開發將直接沿用新版 UI 風格、Tailwind CSS 4 + Nuxt UI 元件與 Design Tokens 進行實作。
