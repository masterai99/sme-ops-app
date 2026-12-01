# 取代 LINE 與 LIFF — 功能對應與通知設計

> 目標：**App 成為員工的唯一入口**，LINE 與 LIFF 退場。
> 這份文件盤點 LINE/LIFF 那側現在做了什麼、App 怎麼接、以及什麼條件下才能真的關掉。
>
> 最後更新：2026-12-01

---

## 一、盤點：那側現在有什麼

### LIFF（`sme-ops-liff`）
47 條路由、約 2 萬行 React。資料全走 `liff_*` RPC，LINE SDK 只用來拿 `line_user_id`。
→ 分期對照見 `PLAN.md` 第三節。**沒有技術障礙，是工作量問題。**

### LINE bot（`line-webhook`，6505 行）

| 類別 | 規模 | 內容 |
|---|---|---|
| 通知 | 43 種 type、18 個卡片建構函式、27 個 bubble | 在 `hr-notify`（1792 行） |
| 文字指令 | 約 40 個（中英別名） | `/打卡` `/請假` `/薪水` `/班表` `/簽核` `/任務` `/費用` `/管理 全覽` … |
| 查詢卡片 | 5 類 | `card-clock` `card-salary` `card-schedule` `card-summary` `card-approval` |
| 卡片動作 | 10 postback、9 uri、4 message | 核准／駁回／回報完成／認領代班／薪資解鎖 |
| 薪資 PIN | — | 卡片上解鎖薪資 |
| **群組** | `line_groups` 表、`join` 事件 | 門市群組裡下指令、群發摘要 |

### 各自在 App 的對應

| 那側 | App | 難度 |
|---|---|---|
| LIFF 47 路由 | 原生頁面 | 工作量大，無障礙 |
| 43 種通知 | FCM + 收件匣（第三節起） | 中 |
| 約 40 個文字指令 | **導覽，不是指令** | 低 —— 指令本來就只是捷徑，目的地都是 App 本來就有的畫面 |
| 5 類查詢卡片 | 對應頁面的摘要區塊 | 低 |
| 10 個 postback | 原生按鈕，**共用同一批 RPC** | 低（見第六節） |
| 薪資 PIN | 生物辨識 | 低，且體驗更好 |
| **群組** | **沒有直接對應** | **見第二節** |

---

## 二、唯一真正的缺口：群組

文字指令、卡片、通知都能在 App 裡做得更好。**只有群組不行** ——
App 不是聊天室，沒有「在門市群組裡大家一起看到」這件事。

現況用途需要你確認實際情形，但技術上的替代方案是這些：

| 群組現在的用途 | App 的對應 |
|---|---|
| 群發公告給一間店 | 推播給該店所有人 + 公告頁（可追誰已讀，LINE 做不到） |
| 主管在群組下 `/管理 全覽` 看團隊狀況 | 團隊儀表板（本來就該是個畫面，不是一張卡片） |
| 大家在群組裡討論某張單 | 單據頁的留言串（綁在單上，不會被其他訊息沖掉） |
| 臨時找人代班 | 代班認領（已有 `claim:cover`，先搶先贏） |

**這些其實都比群組好** —— 群組的訊息會被沖掉、無法標記已讀、無法搜尋、
離職員工還留在群裡。但「取代」這件事會讓人不習慣，這是產品決定不是技術決定。

**需要你拍板**：群組要不要一起收掉？還是公告類留在 LINE 群組、個人事務全部進 App？

---

## 三、通知設計：三條原則

### 1. Flex JSON 不搬，觸發邏輯全留

flex 是 LINE 專屬的渲染格式，搬進 App 等於重寫一個直譯器。真正的資產是另外三樣，
一行都不用改：

- **什麼時候該通知** —— DB trigger + `hr-notify` 的 43 種 `type`
- **該通知誰**（簽核鏈、代簽、加簽）—— `hr-notify` 內既有的解析
- **按鈕按下去做什麼** —— `line-webhook/postback-*.ts` 的註冊式 dispatch

`hr-notify` 的輸入是 `{ employee_id, type, details }`。**FCM 分支就加在這裡** ——
`type` 本來就是分類鍵，不需要另立一套。

### 2. 推播只帶鑰匙，不帶內容

FCM payload 只放 `type` + 單據 id + 一行標題。App 收到後**開畫面、即時讀 DB**，
不從推播內容渲染。

- 不會重演 flex 客戶端快取顯示舊資料的問題
- 單據被別人先簽掉了，點開看到的是現況而不是三小時前的快照
- 改一個欄位不必動 27 個 bubble

### 3. 「待我處理」不可依賴通知表

**這是本設計最重要的一條。**

推播與資料列都可能掉。如果待辦清單是從通知表長出來的，一次寫入失敗或一次推播
遺失，就等於有一張單從世界上消失了 —— 而且沒有人會發現，因為畫面上本來就不該
有它。這種漏單在簽核系統裡是最糟的故障。

| | 資料來源 | 性質 |
|---|---|---|
| **待我處理** | 即時呼叫 `liff_list_pending_approvals` 等 RPC | 真相。推播掉了也看得到 |
| **通知** | `notifications` 表 | 歷史與已讀狀態。掉了只是少一則紀錄 |

推播是「提醒你去看」，不是「唯一的入口」。

---

## 四、資料模型

### `device_tokens` — 裝置推播權杖

```
id              bigserial PK
employee_id     int    FK employees(id) ON DELETE CASCADE
token           text   NOT NULL
platform        text   NOT NULL   -- 'android' | 'ios'
app_version     text
last_seen_at    timestamptz NOT NULL DEFAULT now()
disabled_at     timestamptz            -- FCM 回報失效時標記，不刪列
organization_id int
UNIQUE (token)
```

- **一人多裝置**：不加 `UNIQUE(employee_id)`。換手機、同時有平板都正常。
- **失效標記而非刪除**：FCM 回 `UNREGISTERED` 時寫 `disabled_at`，保留可追查。
- `last_seen_at` 每次開 App 更新；超過 60 天未見的推播時跳過。
- RLS：員工只能讀寫自己的列。

### `notifications` — 收件匣

```
id              bigserial PK
employee_id     int    NOT NULL FK employees(id) ON DELETE CASCADE
type            text   NOT NULL   -- 沿用 hr-notify 的 43 種
title           text   NOT NULL   -- 一行，不含會變動的狀態字
subject_table   text               -- 'leave_requests' / 'tasks' / ...
subject_id      bigint             -- 點進去要開哪一筆
actionable      boolean NOT NULL DEFAULT false
read_at         timestamptz
created_at      timestamptz NOT NULL DEFAULT now()
organization_id int
```

- `title` **不寫會變動的狀態**（「待簽核」這種）。列表上的狀態一律即時從單據讀，
  否則收件匣會跟單據說不一樣的話。
- `actionable` 只用於分頁顯示，**不作為待辦的真相**（見原則 3）。
- 索引：`(employee_id, read_at NULLS FIRST, created_at DESC)`。

### `employees` 加一欄

```
notify_channel  text NOT NULL DEFAULT 'line'   -- 'line' | 'app' | 'both'
```

遷移期的開關，見第七節。

---

## 五、推播 payload 契約

同時送 `notification`（讓 OS 穩定顯示）與 `data`（給 App 路由）。
只送 data-only 的話，Android 在省電模式下可能延遲到使用者打開 App 才送達。

```jsonc
{
  "notification": {
    "title": "李小明 送出請假申請",      // 一行，建立當下就固定
    "body":  "特休 12/05 ~ 12/06"        // 不含狀態字
  },
  "data": {
    "type":          "leave_submitted",  // hr-notify 的 type，原樣帶
    "subject_table": "leave_requests",
    "subject_id":    "4821",
    "notif_id":      "99312"             // 用來標已讀
  },
  "android": { "priority": "high" },
  "apns": { "headers": { "apns-priority": "10" } }
}
```

**`data` 的值一律是字串** —— FCM 的 data 欄位不接受其他型別，傳數字會在不同平台上
被轉成不一致的結果。

### 型別 → 畫面

43 種 `type` 收斂成 8 族，App 用族別決定開哪個畫面，不是 43 個 switch：

| 族 | type | 開啟 |
|---|---|---|
| 請假 | `leave_submitted` `leave_approved` `leave_rejected` | 請假單詳情 |
| 加班 | `ot_approved` `ot_rejected` `comp` | 加班單詳情 |
| 補打卡 | `correction_*` | 補打卡單詳情 |
| 簽核關卡 | `step_assigned` `extra_*` `approval_delegated` `pending` `approved` `rejected` | 該單據的簽核頁 |
| 單據 | `form_submission_*` `form_binding_fill_assigned` `goods_transfer_*` `expense_settle_todo` `receipt_pending` | 對應單據詳情 |
| 任務 | `task_auto_started` `task_mentioned` `task_with_bindings_assigned` | 任務詳情 |
| 班表 | `schedule_published` | 我的班表 |
| 其他 | `store_audit_*` `interview_completed` `contract_expiry_batch` | 對應頁或收件匣 |

**未知 type**：後端新增型別時 App 不會同步更新。遇到不認識的 `type`，
開收件匣並顯示 `title` —— 不白畫面、不崩潰、也不悄悄忽略。

---

## 六、動作層：共用同一條後端路徑

卡片上的 10 個 postback 由 `line-webhook/postback-*.ts` 處理，最後呼叫這七支 RPC：

```
hr_chain_approve            liff_approve_request
liff_approve_off_request    liff_approve_transfer
liff_store_audit_approve    liff_advance_offer_approval
process_extra_signer
```

**App 的原生按鈕直接呼叫這同一批**，不另寫路徑：

- 簽核推進必走 DB trigger 是既定鐵則，共用才保證一致
- 否則會出現「App 簽的跟 LINE 簽的結果不一樣」，這種 bug 極難追
- 後端改簽核邏輯時兩邊自動同步

| postback | App |
|---|---|
| `approve:request` / `reject:request` | 簽核頁的核准／駁回 |
| `cancel:request` / `resend:request` | 撤回／重送 |
| `complete:task` / `postpone:task` / `note:task` | 任務頁的回報完成／延期／備註 |
| `claim:cover` | 代班認領 |
| `unlock:salary` / `setup:salary` | 薪資解鎖（改用生物辨識） |

駁回原因目前是「postback 後等使用者打字」的兩段式流程（`pending.action =
approval_reject_reason`）。**App 不需要那段**：同一畫面填原因再送出，少一次來回。
送出時呼叫的仍是同一支 RPC。

---

## 七、遷移期：雙推與切換

不是所有人同天裝 App。沒處理好的話同一件事收兩次，很快就會有人把通知整個關掉 ——
那比沒做還糟。

`employees.notify_channel`：

| 值 | 行為 | 何時進入 |
|---|---|---|
| `line` | 只推 LINE（現況） | 預設 |
| `both` | 兩邊都推 | App 剛裝好的觀察期 |
| `app` | 只推 FCM | 確認推播可靠後 |

1. App 首次成功註冊 token → 自動從 `line` 升到 `both`
2. 觀察期（建議 14 天）推播正常 → 改為 `app`
3. **退場機制**：`app` 狀態下若該員工所有 token 都已 `disabled_at`，**自動退回 `line`**。
   手機遺失、重裝、關閉通知權限都會落到這條 —— 沒有它，那個人會從此收不到任何通知
   而且沒人知道。

第 3 點不能省。這是整個遷移期唯一會造成「通知靜默消失」的路徑。

---

## 八、安靜時段

現有 `notification_quiet_queue` 已實作台灣 20:00–08:00 不打擾（存 LINE 訊息，
`send_after` 到點再送）。

FCM 沿用**同一條規則**，但那張表存的是已渲染好的 LINE 訊息，不能直接重用：

- **A（建議）**：佇列改存 `{ employee_id, type, details }`，到點再依 `notify_channel`
  渲染成 LINE 或 FCM。一份規則、兩種出口。
- B：另開一張 FCM 佇列。規則變兩份，之後調時間一定漏改一邊。

**例外**：安靜時段只擋告知類。緊急的（天災停班、當日班表異動）要立即送達。
需要在 `type` 上標記哪些可延後 —— 43 種目前都沒分級，**實作前要先補**。

---

## 九、失敗處理

| 情況 | 行為 |
|---|---|
| 使用者拒絕通知權限 | App 內明顯但不阻擋的橫幅說明「你將收不到簽核提醒」，提供前往系統設定的捷徑。不反覆彈窗。 |
| FCM 回 `UNREGISTERED` / `INVALID_ARGUMENT` | 標 `disabled_at`。若該員工已無可用 token，依第七節退回 `line`。 |
| 推播送達但 App 被清除資料 | 無影響 —— 待辦是即時算的，開 App 就看得到。 |
| 通知表寫入失敗 | 記 log，**不阻斷**原本的推播與單據流程。收件匣少一則可接受，單據卡住不行。 |
| iOS 未設定 APNs 憑證 | 推播靜默失敗。上線前必須實機驗證，不能只看後端回 200。 |

---

## 十、退場條件

不是「做完就關」，而是**逐項達標才關**。順序由低風險到高風險：

| 階段 | 關掉什麼 | 達標條件 |
|---|---|---|
| 1 | LIFF 的低權限頁 | App 對應頁上線、該族通知走 FCM、裝機率 > 90% |
| 2 | LINE 文字指令 | App 導覽覆蓋全部約 40 個指令的目的地 |
| 3 | LIFF 全部路由 | 47 條全部有 App 對應 |
| 4 | 個人通知走 LINE | 全員 `notify_channel = app` 且連續 30 天無退場事件 |
| 5 | 群組 | **待你拍板**（第二節） |

**全程不動現有 flex**，一個字都不改。LINE 那側維持原樣直到被關掉為止 ——
遷移期間任何一步出問題都要能退回去。

### 需要先補的前置

- 43 種 `type` 分級（可延後／須即時）
- Firebase 專案與 FCM 設定（Android 免費；iOS 推播需 Apple 開發者帳號 + APNs）
- 群組用途盤點與產品決定
