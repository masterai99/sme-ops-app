# SME Ops App — 開發計畫

> 目標：**LIFF 功能完整移植**、**做出原生 App 的價值**、**部署一次到位**。
> 最後更新：2026-12-01

---

## 一、已拍板的決策

| 題目 | 決定 | 理由 |
|---|---|---|
| **散佈方式** | **企業內部派發**（Apple Business Manager / MDM + Android 直接安裝 APK） | 內部員工工具，不經 App Store 審核。更新快，不受審核規則牽制 |
| **登入** | **只用 LINE 登入** | 與 LIFF 同一組身分（現有 86 筆綁定可直接沿用）。因不上架 App Store，無 Sign in with Apple 的強制要求 |
| **背景定位** | **不做** | 跨 Android 廠商到達率約八成且無規律，不適合作為考勤依據。詳見下方 |
| **後端** | **零重寫**，直接用現有 `liff_*` RPC 與 `clock-in` Edge Function | 業務邏輯（假別額度、班表淨工時、簽核鏈、軟刪過濾）長期調校累積，重寫等於重踩 |
| **LIFF 與 LINE 去留** | **取代**，遷移期並存 | 目標是 App 成為唯一入口。遷移期間 LIFF 與 LINE bot 原樣保留當退路，逐項達標才關 —— 退場條件見 `REPLACE-LINE.md` 第十節 |

### 為什麼不做背景定位

技術上做得出來，但無法保證可靠：

- **廠商殺背景**：小米、華為、OPPO、vivo 各有省電策略會凍結背景程序，需使用者手動逐一關閉，路徑各家不同
- **系統回收**：Android 低記憶體優先殺背景服務；iOS 會暫停 App，回報間隔不可預測
- **耗電**：員工會因手機發燙或掉電而主動關閉
- **精度**：室內、地下室、騎樓漂移數十至數百公尺屬常態

即使採用 foreground service + 常駐通知（Android 標準做法），跨機型到達率約八成，
失敗無規律、難重現、難向使用者解釋。**作為考勤依據會製造比它解決更多的爭議。**

替代方案（視情境選用，皆比背景定位可靠）：

| 需求 | 做法 |
|---|---|
| 防代打卡 | 打卡當下定位 + 拍照 + 裝置綁定 |
| 外出勤務 | 出發／抵達手動按鈕，各打一點 |
| 巡店軌跡 | 點位貼 QR code，掃碼打點 |
| 確認在店內 | **門市 Wi-Fi SSID 比對** —— `stores.allowed_wifi` 欄位已存在，室內遠比 GPS 可靠且不耗電 |

---

## 二、打卡設計（v1 核心）

LIFF 的 `Clock.jsx` 必須自寫「看門狗」繞過 webview geolocation callback 不回的問題。
原生定位沒有這個毛病 —— 這是 App 最直接的價值。

### 範圍判定在後端，不在 App

初稿原本寫「App 判斷是否在半徑內，過了才送出」。讀過 `clock-in/index.ts` 後修正：
**比對已經在後端做**，而且做得比前端能做的更完整 —— 它會輪巡主要店 + `additional_stores`
的每一家，GPS 不過改試門市網路 IP 白名單，還讀 `stores.clock_in_method` 決定某店是否
只認 GPS。App 自己再算一份，就是第二個真相來源；兩邊門檻一旦不同步就會產生考勤爭議。

App 只做三件事：取得定位、送出、把後端的判定原原本本講清楚。

```
開啟打卡頁
  ├─ 讀今日紀錄（以 6 點換天的工作日查，夜班跨午夜才不會誤顯示「上班」）
  └─ 顯示大按鈕（上班／下班／今日已完成）+ 模式（一般／外出）

按下按鈕
  ├─ 一般模式 → 取定位；取不到 → 問過本人仍可送（門市網路可當佐證）
  │   外出模式 → 跳過定位，後端本來就免驗
  ├─ 呼叫 clock-in Edge Function
  └─ 依回應分流：
      ├─ 成功            → 震動回饋 + 更新畫面（外出等提醒另外顯示）
      ├─ 403 gps_weak    → 告知精度與門檻，確認後帶 force_weak_gps 補送
      ├─ 403 超出範圍    → 攤開逐店理由（差幾公尺／IP 不在白名單）+ 可改外出打卡
      ├─ 409 已打過      → 刷新畫面讓它說實話
      └─ 連線失敗        → 明確告知 + 可重試（不偽裝成功）
```

**雙重驗證**：GPS 半徑 + 門市網路 IP 白名單，後端自動輪替。室內 GPS 不準時，網路可作為佐證。

**離線佇列**（尚未實作）：收訊差是門市常態。但有個必須先解決的問題 ——
Edge Function 以**伺服器收到請求的時間**寫入打卡時間，補送的那筆會記成補送當下，
不是原本按下去的時間。靜默接受這個偏差會直接製造薪資爭議。
預定做法：佇列保留按下當時的時間，補送成功若已超過數分鐘就不靜默送出，
改為明示並導向既有的「補打卡」流程。

---

## 三、LIFF 功能對照（47 條路由）

### A. 低權限員工 — v1 範圍

| LIFF 路由 | 功能 | App 位置 |
|---|---|---|
| `/clock` | 打卡 | 打卡分頁 |
| `/clock-correction` | 補打卡 | 申請 |
| `/early-leave` | 提早下班登記 | 申請 |
| `/my-schedule` | 我的班表 | 班表分頁 |
| `/attendance-history` | 出勤紀錄 | 班表 → 紀錄 |
| `/attendance-issues` | 打卡異常 | 班表 → 異常 |
| `/leave` | 請假 | 申請 |
| `/leave-balance` | 假期額度 | 申請 → 額度 |
| `/overtime` | 加班申請 | 申請 |
| `/off-request` | 排休申請 | 申請 |
| `/salary` | 薪資袋 | 更多 |
| `/approval-status` | 我的簽核進度 | 更多 |
| `/benefits` | 我的福利 | 更多 |
| `/cover-invitations` | 待認領代班 | 班表 |

### B. 一般員工 — v2

`/expense-request` `/expenses` `/business-trip` `/transfer-request`
`/resignation` `/leave-of-absence` `/personnel-transfer` `/store-repair`
`/work-orders` `/tasks` `/tasks/new` `/todo` `/task-confirmations`
`/documents` `/training` `/training/course/:id`

### C. 主管 / 專職 — v3

`/approve` `/reject-reason` `/dashboard` `/store-audits` `/store-audit/:id`
`/store-audits/new` `/repair-orders` `/renovation-quotes` `/collections`
`/preorders` `/performance` `/recruitment` 及其子頁

---

## 四、原生價值

| 能力 | 用途 | LIFF 的限制 |
|---|---|---|
| **原生定位** | 打卡半徑判定 | webview geolocation callback 可能不回，需自寫看門狗 |
| **推播通知** | 簽核待辦、班表異動、代班求救 | 靠 LINE 推播，封鎖官方帳號即收不到 |
| **離線佇列** | 收訊差先存本機，連線自動補送 | 斷線直接白屏 |
| **生物辨識** | 薪資解鎖取代 4~6 位密碼 | 無此能力 |
| **震動回饋** | 打卡成功的觸覺確認 | 無 |
| **本地通知** | 下班提醒、忘打卡提醒 | 無 |
| **相機** | 補打卡證明、費用單據、稽核照片 | 須經 LINE 選圖，流程冗長 |
| **Wi-Fi 比對** | 室內位置佐證 | 無法讀取 SSID |

---

## 五、分期

### v0 — 地基 ✅
- [x] 專案建立、建置鏈打通（APK 可產出）
- [x] 設計系統（亮色、大字、56dp 觸控、三重狀態表達）
- [x] 後端存取層（直接用 `liff_*` RPC）
- [x] 打卡頁骨架：顯示今日出勤
- [x] 決策定案（散佈方式、登入、背景定位）

### v1 — 打卡閉環 + 低權限功能
- [x] 打卡閉環：定位 → 送出 → 後端判定分流 → 震動回饋
- [x] 定位權限宣告（Android manifest + iOS Info.plist；少了 iOS 的會當場閃退）
- [x] 失敗路徑的單元測試（照後端實際回應格式寫，後端改了會先紅）
- [x] LINE 原生登入（`flutter_line_sdk`）—— **沿用 LIFF 既有的 LINE Login channel
      `2012816064`**（LIFF ID 的前半段就是它）。不可另開：LINE 的 user ID 綁 provider，
      換 provider 會讓 `employee_line_accounts` 既有綁定全部對不上。
      登入後還要向後端確認綁得到員工才算成功，否則會存進一個查無資料的身分。
- [ ] 離線佇列（需先解決上述補送時間偏差）
- [ ] 班表、出勤紀錄
- [ ] 請假、加班、補打卡、排休
- [ ] 薪資袋（生物辨識解鎖）
- [ ] 推播（FCM）
- [ ] 多語言（中／英／越，沿用 LIFF 字典 520 筆 + patterns 樣式層）

### 平台門檻（LINE SDK 要求，已套用）
- Android `minSdk 24`（Android 7.0）
- iOS 部署目標 `15.0` —— 等於 iPhone 6s 以後都支援，只排除 iPhone 6 及更舊的機型
- iOS `Info.plist` 需 `CFBundleURLTypes`（授權完跳回 App）與
  `LSApplicationQueriesSchemes: lineauth2`（喚起 LINE）。缺一就會卡在 LINE 回不來。
- LINE Login channel 的 App 設定要填 iOS bundle ID、Android 套件名與**簽章指紋**。
  debug 與 release 的指紋不同，兩組都要加（欄位可填多組）。

### v2 — 一般員工功能
### v3 — 主管功能

---

## 六、每次提交前的檢查

- [ ] `flutter analyze` 零 error
- [ ] `flutter test` 全過
- [ ] `flutter build apk --debug` 成功
- [ ] 新增權限已寫入 `Info.plist` / `AndroidManifest.xml` 並附具體用途說明
- [ ] 新頁面在 **無網路**、**無資料**、**錯誤** 三種狀態下都不白屏
- [ ] 觸控目標 ≥ 56dp、文字對比 ≥ 4.5:1
- [ ] 失敗路徑有明確訊息，不靜默失敗、不偽裝成功
