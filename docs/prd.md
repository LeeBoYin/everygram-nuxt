# Everygram PRD（產品需求書）

> 說明 Everygram 是什麼、給誰用、要做哪些功能，以及先後順序。原本叫 Product Roadmap，2026-12-26 改名並瘦身。
> 單一功能怎麼做、為什麼這樣做，寫在各功能的 Spec（`docs/specs/`）。開發進度看[工作總表](https://claude.ai/artifact/TjCavk7z51p1GcWCpqvkZu)。
> 閱讀版（有側邊目錄）：[prd.html](./prd.html)，由本文件產生；修改本文件後請執行 `node scripts/build-prd.mjs` 更新。

## 產品定位

1. **核心定位**：精緻的個人輕量化工具（類 Flighty / Notion）＋高質感公開分享。
2. **社群邊界**：不做重度站內社群互動（留言、好友、追蹤、訂閱、動態牆），而是專注把分享內容與卡片做精緻，順利銜接到 IG / Threads / FB / LINE 等外部社群平台；站內互動上限維持在「**公開個人頁**」與「**輕量收藏（收藏公開行程或裝備）**」。
3. **後端策略**：基於上述定位與成本考量，後端確定**續留 Firebase**，不進行資料庫重寫，將開發資源集中在 Roadmap 新功能與視覺質感。

技術架構見 [tech-stack-upgrade.md](./plans/tech-stack-upgrade.md)。

## 使用者與核心假設

**重點對象**：新使用者與現有使用者。「註冊了但還沒開始」的人不特別召回，但回來時同樣會用到新的新手起點。

**核心假設（待驗證）**：使用者最可能在「快要出一趟行程」時開始記錄，用手機在行程頁邊打包邊建立裝備庫。後台數據顯示不少使用者停在 0 件裝備，而開始建立的人多半會繼續建下去，因此先降低「第一件」的門檻；至於沒開始的原因與裝置比例，仍需訪談與數據確認。

## Roadmap

順序於 2026-12-22 討論，5 以後與「穿插」都是暫定。相同編號代表同一批進行；「穿插」可以找空檔進行。

| 順序 | 功能                                                                | 狀態                     | 說明                                   |
| ---- | ------------------------------------------------------------------- | ------------------------ | -------------------------------------- |
| 1    | [新手起點](./specs/onboarding/spec.md)                              | 已併入 `develop`，待上線 | 介紹視窗、空白狀態、匯入其他行程的裝備 |
| 4    | [整個行程的統計圖卡](./specs/trip-share-card/spec.md)               | 討論中                   | 單張照片的分享圖已完成                 |
| 5    | [行程裝備加入流程改善](./specs/add-gear-flow/spec.md)               | 討論中                   | 捲動定位、入口位置等                   |
| 6    | [裝備願望清單](./specs/gear-wishlist/spec.md)                       | 定案待做                 |                                        |
| 7    | [自訂標籤與裝備排序切換](./specs/tags-sorting/spec.md)              | 定案待做                 | 裝備變多後才較有用                     |
| 8    | [行程範本](./specs/trip-templates/spec.md)                          | 定案待做                 |                                        |
| 9    | [統計圖表](./specs/gear-stats/spec.md)                              | 討論中                   | 和其他 9 的順序未定                    |
| 9    | [常用裝備組合](./specs/gear-kits/spec.md)                           | 討論中                   | 裝備庫裡的一組裝備，和行程範本不同     |
| 9    | [收藏別人的行程](./specs/save-trips/spec.md)                        | 討論中                   |                                        |
| 9    | [新功能 Email 電子報](./specs/newsletter/spec.md)                   | 討論中                   | 寄信方式待決定                         |
| 穿插 | [Donate 連結](./specs/donate/spec.md)                               | 定案待做                 |                                        |
| 穿插 | [新功能通知](./specs/feature-announcements/spec.md)                 | 定案待做                 |                                        |
| 穿插 | [隱私權政策、常見問題、功能教學](./specs/help-and-policies/spec.md) | 部分完成                 | 服務條款已完成                         |
| 穿插 | [手機版裝備庫類別快速導覽](./specs/category-quick-nav/spec.md)      | 討論中                   |                                        |
| 穿插 | [手機版體驗的其他改善](./specs/mobile-dialogs/spec.md)              | 討論中                   | 視窗規則、返回鍵與離線已完成           |

「快速建立多件裝備」於 2026-12-24 暫緩，構想放在工作總表的「點子庫」。

## 已完成的功能

| 範圍 | Spec                                                                                                                                                                                                                                                                                                                                      |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 裝備 | [新增、檢視與編輯裝備](./specs/gear-editor/spec.md)<br>[自訂分類](./specs/gear-categories/spec.md)<br>[從 LighterPack 與試算表匯入](./specs/import-gears/spec.md)<br>[匯出與匯回](./specs/export-import/spec.md)                                                                                                                          |
| 行程 | [從裝備庫加入行程](./specs/select-gears/spec.md)<br>[行程頁頭改版](./specs/trip-header/spec.md)<br>[行程照片與標註](./specs/trip-photos/spec.md)<br>[照片分享圖](./specs/share-image/spec.md)<br>[打包確認清單](./specs/packing-list/spec.md)<br>[複製行程](./specs/clone-trip/spec.md)<br>[公開行程頁](./specs/public-trip-page/spec.md) |
| 全站 | [UI 風格改版與深色模式](./specs/ui-redesign/spec.md)<br>[手機版導覽與 PWA](./specs/mobile-nav-pwa/spec.md)<br>[手機版視窗規則與 Android 返回鍵](./specs/mobile-dialogs/spec.md)<br>[離線使用](./specs/offline/spec.md)<br>[啟動速度與更新提示](./specs/app-startup/spec.md)                                                               |
| 管理 | [事件追蹤與事件分析](./specs/event-tracking/spec.md)<br>[管理後台](./specs/admin-dashboard/spec.md)                                                                                                                                                                                                                                       |
