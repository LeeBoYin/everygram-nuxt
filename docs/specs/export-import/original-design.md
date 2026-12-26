# 匯出與匯回：原始設計

> 原文搬自 Roadmap（2026-12-26），保留當時的規劃與理由，內容可能已經改變。目前的做法以 [Spec](./spec.md) 為準。

## 給後續實作規格的技術備忘（已實作，保留實作前的紀錄）

- **現有程式**：匯入的檢查在 `utils/csv-gears.ts`，頁面為 `pages/import-gears-from-csv.vue`，挑選畫面 `components/ImportGearsWidget.vue` 與 LighterPack 匯入共用。個人選單為 `components/UserMenu.vue`（桌機）與 `components/MobileMenuContent.vue`（手機）。
- **裝備編號**：使用現有的 `gear` 文件 id，不需新增資料欄位。只比對目前使用者自己的裝備。
- **更新**：`stores/user-gears.ts` 目前只有一次更新一件的 `updateGear`，需另做批次更新，並沿用它處理封存與還原的規則；匯入的封存日期要保留，不能改成匯入當天。
- **比對內容**：先統一格式（重量與價格的小數位、日期、分類）再比較，只比檔案裡有的欄位。
- **件數上限**：第一批取消勾選的裝備，再次上傳時會再出現並占名額，需避免一直輪不到後面的裝備。
- **試算表公式**：內容以 `=`、`+`、`-`、`@` 開頭時，要避免被試算表當成公式執行，匯回時還原成原本的內容。
- **實機驗測（待進行）**：iPhone 加入主畫面後的下載方式、手機上傳檔案，以及用 Numbers、Excel、Google 試算表修改後匯回。
