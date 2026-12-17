# 01hr — 上架資料與表單答案

填 App Store Connect 與 Google Play Console 用的參考。資料處理的答案依程式實際行為整理（2026-12-09，expo-i18n 分支）；
App 新增蒐集項目時，這份與 `assets/legal/privacy-policy.json` 要一起更新。

| 項目 | 值 |
|---|---|
| App 名稱（商店） | 01hr 員工好夥伴: 打卡、出勤、薪資（20 字，Apple／Google 上限 30） |
| 主畫面名稱 | 01hr（app.json `name`） |
| Bundle ID / 套件名稱 | `com.smeops.hr` |
| App Store Connect App ID | 6844444532 |
| 隱私權政策網址 | `https://01hr.findyourlight.tw/privacy.html` |
| 刪除帳號網址（Google 必填） | `https://01hr.findyourlight.tw/delete-account.html` |
| 支援網址（Apple 必填） | `https://01hr.findyourlight.tw/support.html` |
| 使用條款（Apple EULA 欄） | `https://01hr.findyourlight.tw/terms.html` |
| 聯絡信箱 | 01hr@masterai.tw |
| 發行方式 | Apple：**Unlisted**（審核通過後向 Apple 申請）；Google Play 沒有 unlisted，見最後一節 |

網頁由 `node scripts/build-privacy-html.mjs` 產生在 `docs/01hr/`，上傳到 01hr.findyourlight.tw 根目錄（Namecheap：~/01hr.findyourlight.tw）。送審前還要：審核用示範帳號。

---

## 1. 商店文案

**分類**：商務 Business（主）／生產力工具 Productivity（次）

### 繁體中文（主要語言）

- **副標題**（30 字內）：員工打卡、請假與薪資一次搞定
- **宣傳文字**：公司人事系統的手機版：打卡、請假、看班表與薪資單，主管隨時簽核。
- **關鍵字**（100 字元內）：打卡,出勤,請假,排班,班表,薪資單,人資,簽核,加班,員工
- **描述**：

```
01hr 是公司人事系統的員工手機版。用你平常收公司通知的 LINE 帳號登入，第一次輸入公司統編與姓名完成綁定，之後就能直接使用。

【打卡】
・GPS 比對門市範圍，上下班一鍵打卡
・外出模式：支援其他門市或外勤時免位置驗證
・今日紀錄、工時一目了然

【申請與簽核】
・請假、加班、補打卡、提早下班、排休、換班、離職、留職停薪
・送出前先算假期額度，不夠會當場提醒
・可附照片證明（如診斷書）
・主管在簽核中心核准或退回，結果即時推播

【班表與薪資】
・查看本月班表、待認領代班
・薪資單以 Face ID／指紋或密碼保護，可確認薪資無誤
・特休、補休餘額與到期提醒

【其他】
・公司文件、教育訓練、員工福利
・支援繁體中文、English、Tiếng Việt、ภาษาไทย

本 App 供採用 SME Ops 人事系統的公司員工使用，需要公司為你建立員工資料後才能登入。
```

### English

- **Subtitle**: Clock in, leave & payslips
- **Promotional text**: Your company's HR system on your phone: clock in, request leave, check your schedule and payslips, and approve requests on the go.
- **Keywords**: clock in,attendance,timesheet,leave,shift,schedule,payslip,HR,approval,employee
- **Description**:

```
01hr is the employee app for your company's HR system. Sign in with the LINE account you already use for company notices, link your account once with your company tax ID and name, and you're ready to go.

CLOCK IN
• One-tap clock in and out, checked against your store's GPS range
• Off-site mode for helping at other stores or working outside
• Today's record and hours at a glance

REQUESTS AND APPROVALS
• Leave, overtime, missed punches, early leave, days off, shift swaps, resignation and leave of absence
• Leave balance checked before you submit
• Attach photos as proof, such as a medical certificate
• Managers approve or return requests in the approval center, with instant notifications

SCHEDULE AND PAY
• This month's schedule and open shifts to cover
• Payslips protected by Face ID, fingerprint or PIN, with a confirm button
• Annual and compensatory leave balances with expiry reminders

ALSO
• Company documents, training and benefits
• Available in Traditional Chinese, English, Vietnamese and Thai

For employees of companies using the SME Ops HR system. Your company must create your employee record before you can sign in.
```

### 截圖（待辦）

需要能登入、且全部是假資料的示範公司才能拍（不能用真員工的畫面）。

- Apple：6.9 吋 iPhone（1320 × 2868）至少 3 張；只支援 iPhone，不用 iPad 圖
- Google：手機截圖至少 2 張（建議 1080 × 1920 以上）＋ 主圖 1024 × 500
- 建議畫面：首頁（快速打卡）、打卡頁、請假表單、簽核中心、班表、薪資單（金額用假資料）

---

## 2. Apple App Store Connect

### App 隱私權（App Privacy）

- **是否蒐集資料**：是
- **追蹤（Tracking）**：否 —— 不跨 App／網站追蹤，不給資料仲介，沒有廣告 SDK

| 資料類型 | 用途 | 連結到使用者 | 用於追蹤 |
|---|---|---|---|
| 聯絡資訊 → 姓名 | App 功能 | 是 | 否 |
| 聯絡資訊 → 電話號碼（員工資料、緊急聯絡人） | App 功能 | 是 | 否 |
| 健康與健身 → 健康（請假附的診斷證明） | App 功能 | 是 | 否 |
| 財務資訊 → 其他財務資訊（薪資） | App 功能 | 是 | 否 |
| 位置 → 精確位置（打卡當下） | App 功能 | 是 | 否 |
| 使用者內容 → 照片或影片（申請附件） | App 功能 | 是 | 否 |
| 使用者內容 → 其他使用者內容（申請事由） | App 功能 | 是 | 否 |
| 識別碼 → 使用者 ID（LINE 使用者 ID、員工編號） | App 功能 | 是 | 否 |
| 識別碼 → 裝置 ID（Firebase 實例 ID、推播權杖） | 分析、App 功能 | 是 | 否 |
| 使用資料 → 產品互動（打卡、送單事件） | 分析 | 是 | 否 |
| 診斷 → 當機資料、其他診斷資料（Sentry） | App 功能 | 是 | 否 |
| 其他資料 → 其他資料類型（職稱、部門、到職日、國籍、性別） | App 功能 | 是 | 否 |

「連結到使用者」都選「是」：Sentry 與 Firebase 都以員工 ID 標記（`src/lib/monitoring.ts`、`src/lib/analytics.ts`）。

### 年齡分級問卷

全部選「無」／「否」→ **4+**。
暴力、性、粗話、藥物、賭博、恐怖、醫療資訊、不受限網頁、使用者自製內容公開分享、聊天、與其他使用者分享位置、交友、廣告：皆否。
（打卡位置只給雇主人資，不是給其他使用者看。）

### 出口合規

已在 `app.json` 設 `ITSAppUsesNonExemptEncryption: false`（只用標準 HTTPS）。

### 審核資訊（App Review Information）

- **示範帳號**：待建立 —— 示範公司 + 假員工，含主管權限（才看得到簽核中心）
- **備註**（英文）：

```
01hr is a business app for employees of companies that use the SME Ops HR system.
Employees sign in with LINE and link their account once with their company tax ID and name.

To review, please use the demo account below, which belongs to a demo company with sample data
(no real people). It has manager permissions so the approval center is visible.

Location is read only when the employee clocks in or out, to check they are within their store's range.
Account deletion: Me tab → Delete account.
```

### Unlisted 發行

App 審核通過後到 <https://developer.apple.com/contact/request/unlisted-app/> 申請。
核准後不會出現在搜尋、排行與推薦，只能用連結下載；之後的更新照常送審。

---

## 3. Google Play Console

### 資料安全性（Data safety）

- **是否蒐集或分享必要資料類型**：是
- **傳輸加密**：是
- **使用者可以要求刪除資料**：是 —— App 內「我的 → 刪除帳號」，或刪除帳號網址；依法須保存的人事紀錄由雇主保留（在說明欄寫明）
- **分享給第三方**：否 —— Supabase、Expo、Sentry、Firebase、LINE 都是代我們處理的服務供應商，依 Google 定義不算分享

| 類別 → 資料類型 | 蒐集 | 必要／選用 | 用途 |
|---|---|---|---|
| 位置 → 精確位置 | 是 | 選用（外出模式可不用） | App 功能 |
| 個人資訊 → 姓名 | 是 | 必要 | App 功能、帳戶管理 |
| 個人資訊 → 電話號碼 | 是 | 必要 | App 功能 |
| 個人資訊 → 使用者 ID | 是 | 必要 | App 功能、帳戶管理 |
| 個人資訊 → 其他資訊（職稱、部門、國籍等） | 是 | 必要 | App 功能 |
| 財務資訊 → 其他財務資訊（薪資） | 是 | 必要 | App 功能 |
| 健康與健身 → 健康資訊（診斷證明） | 是 | 選用 | App 功能 |
| 相片和影片 → 相片 | 是 | 選用 | App 功能 |
| 應用程式活動 → 應用程式互動 | 是 | 必要 | 數據分析 |
| 應用程式資訊和效能 → 當機記錄、診斷 | 是 | 必要 | App 功能、數據分析 |
| 裝置或其他 ID | 是 | 必要 | App 功能、數據分析 |

### 內容分級（IARC 問卷）

- 類別：**所有其他應用程式類型**（All Other App Types）
- 暴力、性、粗話、管制藥物、賭博、恐怖：否
- 使用者互動／分享內容：否（申請只送給公司簽核人，不公開）
- 分享使用者位置給其他使用者：否
- 數位購買：否
- 預期結果：**普遍級（Everyone）**

### 其他聲明

| 項目 | 答案 |
|---|---|
| 目標對象 | 18 歲以上（只給在職員工）—— 不適用「家庭」政策 |
| 廣告 | 否 |
| 應用程式存取權 | 所有功能都需登入 → 提供示範帳號（同 Apple） |
| 政府應用程式 | 否 |
| 金融功能 | 否（只顯示薪資單，不提供金融服務） |
| 健康應用程式 | 否 |
| 新聞應用程式 | 否 |
| 前景服務、背景定位、精確鬧鐘權限 | 不使用 |

### 「Unlisted」在 Google Play 的做法

Google Play 沒有 unlisted。任選其一：

- **封閉測試（建議）**：用 Email 名單或 Google 群組邀請員工；搜尋不到；人數不限；要經 Google 審核
- **內部測試**：最多 100 人，幾乎不審核，最快
- **正式版**：公開可搜尋；但沒綁定的人登入後什麼都看不到
