---
name: release
description: 發布到正式版（develop → master）。只在使用者打 /release 或明確要求發布到 production 時使用。
disable-model-invocation: true
---

# 發布到正式版

完整流程寫在 `AGENTS.md` 的 **Release to production (`/release`)**，照它執行，不要在這裡另外改步驟。

不能省的兩件事：

- 合併 release PR 前，列出這次會上線的內容，等使用者確認。
- 走「本機 build＋上傳」時，`--prod` 之前再確認一次。
