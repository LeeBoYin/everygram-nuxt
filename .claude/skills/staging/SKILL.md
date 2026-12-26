---
name: staging
description: 把最新的 develop 發布到測試站 staging--everygram.netlify.app。只在使用者打 /staging 或明確要求更新測試站時使用。
disable-model-invocation: true
---

# 發布到測試站

完整流程寫在 `AGENTS.md` 的 **Publish to staging (`/staging`)**，照它執行，不要在這裡另外改步驟。

- 只發布已經在 `origin/develop` 上的內容；本機還沒 push 或還沒合併的改動不會包含在內，有的話先提醒使用者。
- 使用者打 `/staging` 就是同意發布，不用再確認一次。
- 只更新測試站，不可以加 `--prod`，也不要合併到 `master`。
