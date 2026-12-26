# 事件追蹤：原始設計

> 原文搬自 Roadmap（2026-12-26），保留當時的規劃與理由，內容可能已經改變。目前的做法以 [Spec](./spec.md) 為準。

## 9. 自家事件追蹤與 Admin 事件分析（Event Tracking）

> 設計定案日期：2026-12-18；實作規格定案日期：2026-12-24，見 [event-tracking.md](../event-tracking/implementation.md)。以下決策已依規格修正，細節以規格為準。
>
> **進度（2026-12-25）**：後端已上線（PR 129）；前端、後台「事件分析」與移除 GA4 已進 `develop`（PR 136），待上線。

## 技術摘要（細節見 [event-tracking.md](../event-tracking/implementation.md)）

- **收集**：保留 `analyticsUtils.log(name, params)` 入口，事件分批送到 Cloud Function，驗證 App Check 並用白名單過濾後才寫入。參數只收固定選項，不收 `trip_id`、名稱等內容。
- **保留**：原始事件與每日會員代號清單約 90 天（Firestore TTL），每日／每月統計永久保留。
- **彙總**：每天凌晨先算好近 7／30／90 天的人數與漏斗。不重複人數不能用每日數字相加，所以要事先算好，「較前期」也直接拿 N 天前的結果來比。
- **移除 GA4**：和前端同一次上線，在那之前照常收集，留作改版前的參考。
- **隱私權政策**：四語言政策原本就沒有提到 Google Analytics，所以是新增自家使用統計的說明，和前端同一次上線。
