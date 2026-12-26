# 自動部署 Cloud Functions 與 Rules

`master` 更新後，GitHub Actions 會自動把 `functions/` 與 `functions-vision/` 部署到正式環境（Firebase project `everygram`）。Workflow：[`.github/workflows/deploy-functions.yml`](../.github/workflows/deploy-functions.yml)。

## 運作方式

| 項目                                 | 說明                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 觸發                                 | push 到 `master`，且變動到 `functions/**`、`functions-vision/**`、`types/types.d.ts`、`utils/constants/analytics-schema.ts`、`utils/constants/gear-brands.ts`、`utils/constants/gear-categories.ts`、`utils/constants/limits.ts`、`utils/category-changes.ts`、`utils/gear-rules.ts`、`i18n/locales/**`、`public/image/logo-horizontal.svg`、`firebase.json` 或 workflow 本身；也可以在 Actions 頁手動執行（`workflow_dispatch`） |
| 為什麼只有 master                    | 只有一個正式環境 project。`develop` 也部署的話，沒測完的 function 會直接上線                                                                                                                                                                                                                                                                                                                                                      |
| 兩把金鑰                             | `GCP_DEPLOY_SA_KEY`：部署用 SA，只負責部署。`FIREBASE_ADMINSDK_JSON`：runtime 用，CI 寫成 `functions/src/everygram-firebase-adminsdk.json`，`index.ts` 用 `cert()` 載入，`tsc` 會把它複製進 `functions/lib/`，一起被部署                                                                                                                                                                                                          |
| 金鑰沒設定                           | 「Check deploy secrets」step 會印 warning 並跳過部署，job 不會失敗                                                                                                                                                                                                                                                                                                                                                                |
| 不會刪 function                      | 沒有 `--force`。刪除請手動：`firebase functions:delete <name> --region asia-northeast1 --project everygram`                                                                                                                                                                                                                                                                                                                       |
| 不要在 CI 跑 `scripts/emulators.mjs` | 它會用假金鑰蓋掉真的                                                                                                                                                                                                                                                                                                                                                                                                              |
| 不跑根目錄 `npm ci`                  | functions build 只複製根目錄的檔案再跑 `tsc`，不需要 root 套件；省掉 `nuxt prepare`                                                                                                                                                                                                                                                                                                                                               |

### `functions-vision/`（裝備輪廓）

獨立的 codebase（`firebase.json` 的 `vision`），說明見 [trip-photo-shapes.md](./plans/trip-photo-shapes.md)。

| 項目       | 說明                                                                                                                              |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------- |
| 模型檔     | 45 MB，不進 git。部署前由 `npm run models` 從 Hugging Face 下載固定版本並核對 SHA-256，CI 有快取，之後跟著 function 一起上傳      |
| 金鑰       | 不需要 adminsdk 金鑰，使用 function 自己的 runtime SA（`<PROJECT_NUMBER>-compute@developer.gserviceaccount.com`）                 |
| 需要的權限 | runtime SA 要能讀寫 Firestore（`roles/datastore.user`）和讀取 Storage（`roles/storage.objectViewer`）；有 `roles/editor` 就已足夠 |
| 只部署它   | `firebase deploy --only functions:vision --project everygram`                                                                     |

新增 secret（`defineSecret`）或新的 trigger 類型（例如第一次用 Eventarc 事件）時，部署可能需要額外權限或互動確認。遇到時先在本機 `firebase deploy --only functions` 部署一次，之後再交給 CI。

## 事件追蹤（`recordEvents`、`aggregateAnalytics`）

規格在 `docs/specs/event-tracking/implementation.md`。這兩個 function 在 `functions/`，跟著一般流程部署。事件清單在 `utils/constants/analytics-schema.ts`，只改它也會觸發部署；**新事件要後端先部署**，否則會被 `recordEvents` 丟掉。

以下指令都在本機執行。

### 第一次部署前

`ANALYTICS_HASH_KEY` 用來把 uid 換成會員代號。沒有這個 secret，部署會失敗。值直接從產生器送進 Secret Manager，不會顯示在畫面上：

```bash
openssl rand -base64 32 | firebase functions:secrets:set ANALYTICS_HASH_KEY --data-file - --project everygram
```

**上線後不要更換**，否則同一個會員會被算成兩個人。

部署時 function 的 runtime SA 要能讀這個 secret。CI 的部署 SA 只有 `secretmanager.viewer`，無法自己授權，所以先授權一次：

```bash
gcloud secrets add-iam-policy-binding ANALYTICS_HASH_KEY --project everygram --role roles/secretmanager.secretAccessor --member "serviceAccount:$(gcloud projects describe everygram --format='value(projectNumber)')-compute@developer.gserviceaccount.com"
```

> **未驗證**：是依 firebase-tools 的部署流程推斷（已經授權過就不會再寫 IAM），還沒在 CI 實際跑過。CI 若仍出現 `PERMISSION_DENIED`，改在本機部署一次：`firebase deploy --only functions:recordEvents,functions:aggregateAnalytics --project everygram`。

### 部署後

原始事件和會員代號清單靠 Firestore TTL 在約 90 天後刪除。**沒設定就永遠不會刪除**：

```bash
gcloud firestore fields ttls update expireAt --collection-group=analyticsBatches --enable-ttl --project=everygram
```

```bash
gcloud firestore fields ttls update expireAt --collection-group=analyticsDailyMembers --enable-ttl --project=everygram
```

```bash
gcloud firestore fields ttls update expireAt --collection-group=performanceBatches --enable-ttl --project=everygram
```

確認三個都是啟用狀態（建立中會是 `CREATING`，完成是 `ACTIVE`）：

```bash
gcloud firestore fields ttls list --project=everygram
```

`aggregateAnalytics` 每天 03:00（Asia/Taipei）執行。要立刻確認排程能跑，可以手動觸發，再到 Functions log 看有沒有 `aggregateAnalytics saved`：

```bash
gcloud scheduler jobs run firebase-schedule-aggregateAnalytics-asia-northeast1 --location asia-northeast1 --project everygram
```

### 本機 emulator

`npm run emulator`、`npm run test:functions` 會自己提供假的 `ANALYTICS_HASH_KEY`，不用設定。`functions/.secret.local` 裡已經有這個值時用你的。

## 自動部署 Firestore / Storage rules

另一個 workflow：[`.github/workflows/deploy-rules.yml`](../.github/workflows/deploy-rules.yml)，和 functions 分開，只改 rules 時不用重部署 functions，兩邊失敗也互不影響。

| 項目       | 說明                                                                                                                        |
| ---------- | --------------------------------------------------------------------------------------------------------------------------- |
| 觸發       | push 到 `master`，且動到 `firestore.rules`、`storage.rules`、`firebase.json` 或 workflow 本身；也可手動 `workflow_dispatch` |
| 使用的金鑰 | 只用 `GCP_DEPLOY_SA_KEY`（沿用同一個 `production` environment），不需要 adminsdk 金鑰                                       |
| 部署前測試 | 先跑 `npm run test:rules`（需要 Java 和 firebase-tools），失敗就不會登入、不會部署                                          |
| 部署內容   | `firebase deploy --only firestore:rules,storage`。Firestore indexes 不在範圍內                                              |
| 額外權限   | 部署 SA 要加 `roles/firebaserules.admin`（見下）                                                                            |
| 風險       | rules 部署後立刻對正式環境生效，回復只能再部署舊版                                                                          |

```bash
gcloud projects add-iam-policy-binding everygram --member serviceAccount:github-deployer@everygram.iam.gserviceaccount.com --role roles/firebaserules.admin --condition=None
```

> **未驗證**：`roles/firebaserules.admin` 是依印象列出，官方文件沒有確認。第一次部署若出現 `PERMISSION_DENIED`，依訊息補角色，並回頭更新這份文件。

## 一次性設定：GCP

以下都在本機執行（需 `gcloud` 且已登入有權限的帳號）。

```bash
PROJECT=everygram
PROJECT_NUMBER=$(gcloud projects describe $PROJECT --format='value(projectNumber)')
SA=github-deployer@$PROJECT.iam.gserviceaccount.com
```

| 步驟                               | 指令                                                                                                                                                                                                                                                                       | 為什麼                                                                         |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| 1. 建立部署 SA                     | `gcloud iam service-accounts create github-deployer --project $PROJECT --display-name "GitHub Actions functions deployer"`                                                                                                                                                 | 和 runtime 的 adminsdk 分開，權限最小化                                        |
| 2. 授予角色（每個角色跑一次）      | `for R in roles/cloudfunctions.admin roles/cloudscheduler.admin roles/secretmanager.viewer roles/firebase.viewer roles/serviceusage.serviceUsageConsumer; do gcloud projects add-iam-policy-binding $PROJECT --member serviceAccount:$SA --role $R --condition=None; done` | 見下方角色表                                                                   |
| 3. 允許以 runtime SA 身分部署      | `for T in $PROJECT_NUMBER-compute@developer.gserviceaccount.com everygram@appspot.gserviceaccount.com; do gcloud iam service-accounts add-iam-policy-binding $T --project $PROJECT --member serviceAccount:$SA --role roles/iam.serviceAccountUser; done`                  | 部署時要 act as function 的 runtime SA                                         |
| 4. 建立 key                        | `gcloud iam service-accounts keys create github-deployer-key.json --iam-account $SA`                                                                                                                                                                                       | 內容之後貼進 GitHub secret                                                     |
| 5. 貼進 GitHub 後刪掉本機檔        | `rm github-deployer-key.json`                                                                                                                                                                                                                                              | 不要讓金鑰留在本機或 repo                                                      |
| 6. 設定 Artifact Registry 清理策略 | `firebase functions:artifacts:setpolicy --location asia-northeast1 --project $PROJECT`                                                                                                                                                                                     | 首次部署前先做，不然 CLI 會在部署時詢問，CI（`--non-interactive`）會卡住或失敗 |

### 角色對照

| 角色                                               | 用途                                                                                            |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `roles/cloudfunctions.admin`                       | 建立、更新、刪除 function，以及設定 invoker IAM（`setIamPolicy` 只有 Admin 有，Developer 不夠） |
| `roles/cloudscheduler.admin`                       | 部署 `onSchedule` 時建立或更新 Scheduler job                                                    |
| `roles/secretmanager.viewer`                       | 部署時檢查 `defineSecret` 的 secret 是否存在                                                    |
| `roles/firebase.viewer`                            | CLI 讀取 project 資訊                                                                           |
| `roles/serviceusage.serviceUsageConsumer`          | CLI 檢查、使用已啟用的 API                                                                      |
| `roles/iam.serviceAccountUser`（在 runtime SA 上） | act as runtime SA                                                                               |

> **未驗證**：Firebase 與 Cloud Functions 官方文件沒有列出「CI 部署最小角色」，上面是指定的起始集合，我們沒有實際部署過。2nd gen function 底層是 Cloud Run、Cloud Build、Artifact Registry、Eventarc，部署失敗若出現 `PERMISSION_DENIED`，依錯誤訊息補角色。常見候選：`roles/run.admin`、`roles/artifactregistry.writer`、`roles/eventarc.admin`。補上後請回頭更新這份文件。

## 一次性設定：GitHub

Repo → Settings → Environments。

| 欄位                                        | 值                                                                                                                   | 為什麼                                                              |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Environment name                            | `production`                                                                                                         | workflow 的 `environment: production`                               |
| Deployment branches and tags                | Selected branches → 只加 `master`                                                                                    | 其他分支和 PR 讀不到 secrets                                        |
| Environment secret `GCP_DEPLOY_SA_KEY`      | 部署 SA key 檔的完整 JSON 內容                                                                                       | `google-github-actions/auth` 登入用                                 |
| Environment secret `FIREBASE_ADMINSDK_JSON` | adminsdk key 檔的完整 JSON 內容（Firebase Console → Project settings → Service accounts → Generate new private key） | 寫成 `functions/src/everygram-firebase-adminsdk.json` 給 runtime 用 |

Secrets 一定放在 environment，**不要**放 repo 層級，否則限定 branch 就沒有意義。

## 金鑰輪替

1. 建立新 key：`gcloud iam service-accounts keys create new-key.json --iam-account $SA`（adminsdk 則在 Firebase Console 產生新的）。
2. 把新內容更新到 GitHub environment secret，刪除本機檔案。
3. 在 Actions 頁用 `workflow_dispatch` 對 `master` 手動跑一次，確認成功。
4. 刪除舊 key：`gcloud iam service-accounts keys list --iam-account $SA`，再 `gcloud iam service-accounts keys delete <KEY_ID> --iam-account $SA`。
5. 注意：adminsdk key 換新後，必須重新部署 functions，runtime 才會用到新 key，之後才能刪舊的。

## 上線順序

1. 完成上面的 GCP 設定。
2. 建立 GitHub environment 並填兩個 secrets。
3. 把這個 PR merge 進 `develop`（此時 master 不變，不會部署）。
4. 之後 release（develop → master）碰到上述路徑時自動部署；或先在 Actions 對 `master` 手動執行 `Deploy Cloud Functions` 一次，驗證整條流程。
