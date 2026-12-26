# 手機版導覽與 PWA Spec

> 這份 Spec 在功能完成後補寫（2026-12-26），依據 roadmap、決策紀錄、PR 與 `develop` 的程式整理。原因只寫當時留下的紀錄；找不到的標「未記錄」，推斷的標「推測」。「細節規則」多半搬自 roadmap 的定案內容，裡面的「一、2」等編號指原本 roadmap 的章節；沒有逐條和程式比對，不一致時以程式為準。

| 項目     | 內容                                                                                                                                                                         |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 狀態     | 已上線（[PR 93](https://github.com/LeeBoYin/everygram-nuxt/pull/93)，2026-12-22）                                                                                            |
| 範圍     | 底部導覽列、換頁動畫、加入主畫面                                                                                                                                             |
| 設計稿   | Figma，尚未整理，完成後在這裡補上連結                                                                                                                                        |
| 設計規範 | 共用的顏色與元件樣式以 [design system](../../../pages/design-system.vue)（網站的 `/design-system`）為準                                                                      |
| PR       | [91](https://github.com/LeeBoYin/everygram-nuxt/pull/91)、[92](https://github.com/LeeBoYin/everygram-nuxt/pull/92)、[93](https://github.com/LeeBoYin/everygram-nuxt/pull/93) |

## 1. 需求

**要解決的問題**：手機上的操作不像原生 App。

**使用者可以做什麼**

- 用底部導覽列切換裝備庫、行程、選單。
- 把網站加入主畫面，像 App 一樣開啟。

## 2. 決策與理由

| 日期  | 決定                                                                                                                | 為什麼                                                           | 沒選的做法          | 決定者                 |
| ----- | ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ------------------- | ---------------------- |
| 12/22 | 「查看分享頁」在 App 內開啟，公開頁加回返回按鈕                                                                     | 實機測試沒有開出 in-app browser，沒地方可以返回行程              | 保留 in-app browser | Peizhen                |
| 12/21 | 打包清單入口改卡片加三種狀態；打包頁簡化；卡片選單補「更換封面照片」；裝備庫載入改閃動骨架                          | 載入體驗和行程頁一致（推測）                                     |                     | Peizhen（Antigravity） |
| 12/20 | 頁頭拿掉模糊、按鈕對齊邊緣；底部浮動列固定離底 16px、高 58px；換頁用 iOS 推入推出動畫；停用縮放，狀態列顏色跟深淺色 | 貼近原生 App 手感（推測）                                        |                     | Peizhen（Antigravity） |
| 12/19 | 登入後首頁改裝備庫；手機選單改獨立網址 /menu；公開頁已登入 Logo 改回到我的 Everygram，未登入頁頭放加入按鈕          | 手機打開多半是新增裝備；同網址假頁面會誤跳；公開連結多在瀏覽器開 |                     | Peizhen（Antigravity） |

## 3. User flow

```mermaid
flowchart TD
    A[手機登入] --> B[裝備庫]
    B <--> C[行程列表]
    B <--> D[選單]
    C --> E[行程內頁] --> F[打包清單]
    D --> G[加入主畫面教學]
```

## 4. 畫面

以下是本機用測試資料截的實際畫面。

**裝備庫與底部導覽列**

<img src="images/m-gears.webp" width="300" alt="裝備庫與底部導覽列">

**選單頁**

<img src="images/m-menu.webp" width="300" alt="選單頁">

**加入主畫面**

<img src="images/m-pwa.webp" width="300" alt="加入主畫面">

## 5. 細節規則

- 登入後的首頁是裝備庫，手機的使用者選單是獨立頁面 `/menu`。
- 進入下一層由右往左推入，返回反向。
- 安裝成 App 後停用雙指與雙擊縮放，狀態列顏色跟深淺色。

## 6. 技術規格

**主要檔案**

- [`pages/menu.vue`](../../../pages/menu.vue)
- [`components/PwaInstallSheet.vue`](../../../components/PwaInstallSheet.vue)
- [`composables/use-pwa-install.ts`](../../../composables/use-pwa-install.ts)
- [`plugins/page-transitions.client.ts`](../../../plugins/page-transitions.client.ts)
- [`plugins/pwa-gestures.client.ts`](../../../plugins/pwa-gestures.client.ts)

## 7. 驗收

- [ ] 三個分頁各自記住捲動位置。
- [ ] 加入主畫面後可全螢幕開啟。

## 8. 變更紀錄

| 日期       | 內容                                        |
| ---------- | ------------------------------------------- |
| 2026-12-26 | 加入主畫面的網址拿掉 `source=pwa`（PR 177） |
| 2026-12-26 | 補寫這份 Spec                               |
