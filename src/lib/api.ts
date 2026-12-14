import { supabase } from './supabase';
import { leaveTypeName } from './leaveCodes';

// 後端存取層 —— 沿用現有的 liff_* RPC，零重寫。
//
// 每一支的簽章、回傳形狀都在 2026-12 用真員工（洪伯嘉#10、劉家君#75）
// 對 live DB 實測過，不是照猜的。踩過的坑都寫在對應方法的註解裡 ——
// 這層是 Flutter 版累積下來、跨框架不變的資產，RN 照搬即可。

export type Row = Record<string, any>;

function rows(r: any): Row[] {
  return Array.isArray(r) ? r.filter((x) => x && typeof x === 'object') : [];
}

// base64 → Uint8Array（RN 沒有可靠的 atob；storage.upload 吃 Uint8Array）。
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function b64ToBytes(b64: string): Uint8Array {
  const clean = String(b64 || '').replace(/[^A-Za-z0-9+/]/g, '');
  const len = Math.floor((clean.length * 3) / 4);
  const out = new Uint8Array(len);
  let p = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const a = B64.indexOf(clean[i]);
    const b = B64.indexOf(clean[i + 1]);
    const c = B64.indexOf(clean[i + 2]);
    const d = B64.indexOf(clean[i + 3]);
    const n = (a << 18) | (b << 12) | ((c & 63) << 6) | (d & 63);
    if (p < len) out[p++] = (n >> 16) & 255;
    if (c !== -1 && p < len) out[p++] = (n >> 8) & 255;
    if (d !== -1 && p < len) out[p++] = n & 255;
  }
  return out;
}

export type Attachment = { base64: string; name: string; mime: string };

export class Api {
  constructor(private lineUserId: string) {}

  /** 每支 RPC 第一個參數都是 p_line_user_id。 */
  private rpc(fn: string, args: Row = {}) {
    return supabase.rpc(fn, { p_line_user_id: this.lineUserId, ...args });
  }

  // ── 身分 ────────────────────────────────────────────────────────────
  async me(): Promise<Row | null> {
    const { data } = await this.rpc('liff_get_employee_by_line_user');
    return data && typeof data === 'object' ? data : null;
  }

  /** 自助綁定：以這個 line_user_id + 姓名配對在職員工並綁定（取代官方帳號 /註冊）。
   *  回 { ok, employee_id?, name?, already?, error?('NOT_FOUND'|'MULTIPLE'|'NAME_REQUIRED'), candidates? }。
   *  用法：new Api(候選 line_user_id).bindByName(姓名) —— 綁定前還沒登入，身分帶在建構子。 */
  async bindByName(name: string, displayName?: string | null, taxId?: string | null): Promise<Row> {
    const { data, error } = await this.rpc('liff_bind_by_name', {
      p_name: name, p_display_name: displayName ?? null, p_tax_id: taxId ?? null,
    });
    if (error) return { ok: false, error: error.message ?? 'RPC_ERROR' };
    return data && typeof data === 'object' ? (data as Row) : { ok: false, error: 'UNKNOWN' };
  }

  /** 用統編查公司（綁定前顯示「找到公司：XXX」確認用）。此 RPC 只收 p_tax_id，
   *  不走 this.rpc（那會多塞 p_line_user_id），直接呼叫。回 { ok, name? }。 */
  async orgByTaxId(taxId: string): Promise<{ ok: boolean; name?: string }> {
    const { data } = await supabase.rpc('liff_org_by_tax_id', { p_tax_id: taxId });
    const d = data as any;
    return { ok: !!d?.ok, name: d?.name };
  }

  /** 生效權限碼。liff_my_permissions 正式庫尚未建（實測 404），
   *  所以逐碼問 liff_has_permission(p_perm_code) 當 fallback。 */
  async permissions(codes: string[]): Promise<Set<string>> {
    const out = new Set<string>();
    const results = await Promise.all(
      codes.map(async (code) => {
        const { data } = await this.rpc('liff_has_permission', {
          p_perm_code: code,
        });
        return data === true ? code : null;
      })
    );
    for (const c of results) if (c) out.add(c);
    return out;
  }

  /** 人力儀表板（主管/人資）。liff_hr_dashboard 回 {ok,scope,today,alerts,stats}。
   *  p_store=null → 依身分自動定範圍（admin 全公司、主管自己門市群）。 */
  async hrDashboard(store: string | null = null): Promise<Row | null> {
    const { data } = await this.rpc('liff_hr_dashboard', { p_store: store });
    return data && typeof data === 'object' ? (data as Row) : null;
  }

  // ── 打卡 / 出勤 ─────────────────────────────────────────────────────
  /** 出勤「工作日」：凌晨 6 點前算前一天（夜班跨午夜）。 */
  static workDay(now = new Date()): string {
    const tw = new Date(now.getTime() + 8 * 3600_000); // 轉 UTC+8
    const d =
      tw.getUTCHours() < 6
        ? new Date(tw.getTime() - 86400_000)
        : tw;
    return d.toISOString().slice(0, 10);
  }

  /** 今日打卡。liff_get_today_attendance 是 SETOF → 陣列，沒打卡是空陣列。 */
  async todayAttendance(date = Api.workDay()): Promise<Row | null> {
    const { data } = await this.rpc('liff_get_today_attendance', {
      p_date: date,
    });
    const list = rows(data);
    return list.length ? list[0] : null;
  }

  /** 某月打卡紀錄（SETOF attendance_records）。欄位已用劉家君真資料驗過：
   *  date / clock_in / clock_out / total_hours / is_late / status / clock_in_mode。 */
  async attendanceMonth(yearMonth: string): Promise<Row[]> {
    const { data } = await this.rpc('liff_get_my_attendance_month', {
      p_year_month: yearMonth,
    });
    return rows(data);
  }

  /** 可打卡門市（含座標與允許半徑）。這支收 p_employee_id，不是 p_line_user_id。 */
  async clockStores(employeeId: number): Promise<Row[]> {
    const { data } = await supabase.rpc('liff_get_stores_for_employee', {
      p_employee_id: employeeId,
    });
    return rows(data);
  }

  // ── 班表 ────────────────────────────────────────────────────────────
  /** 某月班表。參數 p_year_month（YYYY-MM），RETURNS TABLE → 陣列。
   *  欄位：sched_date / start_time / end_time（已驗）。 */
  async scheduleMonth(yearMonth: string): Promise<Row[]> {
    const { data } = await this.rpc('liff_get_my_schedule_month', {
      p_year_month: yearMonth,
    });
    return rows(data);
  }

  // ── 假 / 餘額 ───────────────────────────────────────────────────────
  /** 各假別餘額。leave_type 是英文代碼（annual/sick/family_care…），
   *  也可能是自訂結算名稱（中文）。顯示前過 leaveTypeName。 */
  async leaveBalances(): Promise<Row[]> {
    const { data } = await this.rpc('liff_get_my_leave_balances');
    return rows(data);
  }

  /** 特休額度（§38 唯一真相）。回 { ok, is_pt, ft_days, pt_hours, years_worked }。
   *  **勿**自己從 leave_balances 加減特休 —— 那欄可能是舊週年期殘留。 */
  async annualEntitlement(refYear?: number): Promise<Row | null> {
    const { data } = await this.rpc('liff_leave_annual_entitlement', {
      p_ref_year: refYear ?? null,
    });
    return data && typeof data === 'object' ? data : null;
  }

  /** 補休餘額。回 { ok, total_remaining, total_reserved, ledgers[] }。
   *  ledgers 每筆有到期日 —— 只顯示總額會漏掉「哪筆快過期」。 */
  async compTimeBalance(): Promise<Row | null> {
    const { data } = await this.rpc('liff_get_my_comp_time_balance');
    return data && typeof data === 'object' ? data : null;
  }
  /** 我的請假單（給餘額計算用：算已休/簽核中）。 */
  async leaveRequests(): Promise<Row[]> {
    const { data } = await this.rpc('liff_list_leave_requests');
    return rows(data);
  }
  /** 公司福利加給政策（給餘額計算用：法定 + 加給天數）。 */
  async benefitPolicies(): Promise<Row[]> {
    const { data } = await this.rpc('liff_list_benefit_policies');
    return rows(data);
  }
  /** 送出請假單，回傳真 id（附件要靠它寫回）。對齊 LIFF：insData?.id。 */
  async insertLeaveRequest(args: Row): Promise<{ id: number | null; error: string | null }> {
    const { data, error } = await this.rpc('liff_insert_leave_request', args);
    if (error) return { id: null, error: (error as any).message ?? '送出失敗' };
    if (data && typeof data === 'object' && (data as any).ok === false) {
      return { id: null, error: String((data as any).error ?? '送出失敗') };
    }
    const id =
      data && typeof data === 'object'
        ? Number((data as any).id ?? (data as any).leave_id) || null
        : typeof data === 'number'
          ? data
          : null;
    return { id, error: null };
  }
  /** 上傳請假附件到 storage(leave-attachments)並寫回單據。對齊 LIFF uploadAttachments。 */
  async uploadLeaveAttachments(empId: number, leaveId: number, files: Attachment[]): Promise<void> {
    if (!files.length || !leaveId) return;
    const urls: string[] = [];
    for (const f of files) {
      const safe = (f.name || 'file').replace(/[/\\?#%]+/g, '_').replace(/\s+/g, '_');
      const path = `emp-${empId}/${leaveId}-${Date.now()}-${safe}`;
      const { error } = await supabase.storage.from('leave-attachments').upload(path, b64ToBytes(f.base64), {
        cacheControl: '3600',
        upsert: true,
        contentType: f.mime || 'image/jpeg',
      });
      if (!error) {
        const { data } = supabase.storage.from('leave-attachments').getPublicUrl(path);
        if (data?.publicUrl) urls.push(data.publicUrl);
      }
    }
    if (urls.length) {
      await this.rpc('liff_set_leave_attachments', { p_id: leaveId, p_urls: urls });
    }
  }

  // ── 薪資 ────────────────────────────────────────────────────────────
  /** 薪資紀錄。回 { ok, records } 信封，不是裸陣列 —— 當陣列解會永遠空。 */
  async payrollRecords(limit = 12): Promise<Row[]> {
    const { data } = await this.rpc('liff_get_my_payroll_records', {
      p_limit: limit,
    });
    if (!data || data.ok !== true) return [];
    return rows(data.records);
  }

  /** 已發布薪資單（salary_records，每月一筆）。liff_get_my_payroll_records 是空的/舊表，
   *  真正發給員工的薪資在這支（含 month / net_salary / 各加減項 / confirmed）。回裸陣列。 */
  async salaryRecords(): Promise<Row[]> {
    const { data } = await this.rpc('liff_list_my_salary');
    return rows(data);
  }

  /** 員工確認某月薪資無誤。回 { ok, confirmed_at?, error? }。 */
  async confirmSalary(id: number): Promise<{ ok: boolean; confirmed_at?: string; error?: string }> {
    const { data, error } = await this.rpc('liff_confirm_my_salary', { p_id: id });
    if (error) return { ok: false, error: error.message };
    const d = data as any;
    return { ok: !!d?.ok, confirmed_at: d?.confirmed_at, error: d?.error };
  }

  // ── 我送出的單 ──────────────────────────────────────────────────────
  /** 桶名 → [顯示名稱, liff_get_request_chain 吃的 type]。實測桶名。 */
  static readonly SUBMISSION_BUCKETS: Record<string, [string, string]> = {
    leaves: ['請假', 'leave'],
    overtimes: ['加班', 'overtime'],
    corrections: ['補打卡', 'correction'],
    trips: ['出差', 'trip'],
    expenses: ['經常性費用', 'expense'],
    expense_requests: ['費用申請', 'expense_request'],
    form_submissions: ['自訂表單', 'form_submission'],
    resignations: ['離職', 'resignation'],
    loas: ['留職停薪', 'loa'],
    transfers: ['人事異動', 'transfer'],
    headcounts: ['人力需求', 'headcount'],
  };

  /** 我送出過的單。**回的是 11 桶物件，不是陣列** —— 當陣列解會永遠空、
   *  且不報錯。攤平並補 _type（簽核鏈用）/ _label（顯示用）。
   *  請假用假別當標題（過代碼表），其他桶用桶名。 */
  // ── 通知匣 ──────────────────────────────────────────────────────────
  /** App 通知清單（最新在前）。來源 app_notifications（hr-notify 落地）。 */
  async notifications(limit = 50): Promise<Row[]> {
    const { data } = await this.rpc('liff_list_notifications', { p_limit: limit });
    return rows(data);
  }
  /** 未讀數（給 tab 紅點）。 */
  async notificationUnread(): Promise<number> {
    const { data } = await this.rpc('liff_notification_unread_count');
    return typeof data === 'number' ? data : 0;
  }
  /** 標記已讀；不帶 id = 全部標已讀。 */
  async markNotificationRead(id?: number): Promise<void> {
    await this.rpc('liff_mark_notification_read', { p_id: id ?? null });
  }
  /** 登記 Expo 推播 token（轉 dev build 後發免費推播用）。 */
  async registerPushToken(token: string, platform?: string): Promise<void> {
    await this.rpc('liff_register_push_token', { p_token: token, p_platform: platform ?? null });
  }

  async mySubmissions(): Promise<Row[]> {
    const { data } = await this.rpc('liff_list_my_submissions');
    if (Array.isArray(data)) return rows(data); // 舊版若回裸陣列仍相容
    if (!data || typeof data !== 'object') return [];

    const out: Row[] = [];
    for (const [bucket, [label, type]] of Object.entries(
      Api.SUBMISSION_BUCKETS
    )) {
      for (const row of rows(data[bucket])) {
        const t = String(row.type ?? '').trim();
        out.push({
          ...row,
          _type: type,
          _label:
            bucket === 'leaves' && t && t !== 'null'
              ? leaveTypeName(t)
              : label,
        });
      }
    }
    // 各桶各自有序，合起來要重排；新的在前。
    const key = (r: Row) =>
      String(
        r.created_at ?? r.start_date ?? r.date ?? r.effective_date ?? ''
      );
    out.sort((a, b) => key(b).localeCompare(key(a)));
    return out;
  }

  /** 一張單的簽核鏈。status 是英文代碼：completed/current/rejected/pending。
   *
   *  **這支只收 (p_type, p_id)，不收 p_line_user_id** —— 實測若多帶
   *  p_line_user_id 會變成找不到多載而回 404，鏈永遠載不到、畫面空白。
   *  所以直接走 supabase.rpc，不經會自動補 p_line_user_id 的 this.rpc。 */
  async requestChain(type: string, id: number): Promise<Row[]> {
    const { data } = await supabase.rpc('liff_get_request_chain', {
      p_type: type,
      p_id: id,
    });
    return rows(data);
  }

  // ── 下拉選項 ────────────────────────────────────────────────────────
  async lookup(fn: string): Promise<Row[]> {
    const { data } = await this.rpc(fn);
    return rows(data);
  }

  // ── 待簽核（通知）────────────────────────────────────────────────────
  // 人資 + 費用（報帳／費用申請／核銷）；調撥（WMS）仍不在這支 App 範圍。
  // route 決定核准走哪支 RPC；費用三類跟請假一樣走 liff_approve_request(p_type)。
  static readonly APPROVAL_BUCKETS: Record<string, { label: string; route: string; rpcType?: string; hrTable?: string; chainType?: string }> = {
    leaves: { label: '請假', route: 'request', rpcType: 'leave', chainType: 'leave' },
    overtimes: { label: '加班', route: 'request', rpcType: 'overtime', chainType: 'overtime' },
    corrections: { label: '補打卡', route: 'request', rpcType: 'correction', chainType: 'correction' },
    trips: { label: '出差', route: 'request', rpcType: 'trip', chainType: 'trip' },
    expenses: { label: '報帳', route: 'request', rpcType: 'expense', chainType: 'expense' },
    expense_requests: { label: '費用申請', route: 'request', rpcType: 'expense_request', chainType: 'expense_request' },
    expense_settles: { label: '核銷', route: 'request', rpcType: 'expense_settle', chainType: 'expense_settle' },
    off_requests: { label: '希望休', route: 'offRequest' },
    resignation_requests: { label: '離職', route: 'hrChain', hrTable: 'resignation', chainType: 'resignation' },
    leave_of_absence_requests: { label: '留職停薪', route: 'hrChain', hrTable: 'loa', chainType: 'loa' },
    personnel_transfer_requests: { label: '人事異動', route: 'hrChain', hrTable: 'transfer', chainType: 'transfer' },
    headcount_requests: { label: '人力需求', route: 'hrChain', hrTable: 'headcount', chainType: 'headcount' },
    form_submissions: { label: '自訂表單', route: 'formChain', chainType: 'form_submission' },
    shift_swaps_for_peer: { label: '換班（待我同意）', route: 'swapPeer' },
    shift_swaps_for_manager: { label: '換班（待我核准）', route: 'swapManager' },
    task_confirmations: { label: '任務確認', route: 'taskConfirm' },
  };

  /** 待我處理的簽核／確認。回傳攤平後的清單（已補 _bucket/_label/_route 等）。 */
  async listPending(): Promise<Row[]> {
    const { data } = await this.rpc('liff_list_pending_approvals');
    if (!data || typeof data !== 'object') return [];
    const out: Row[] = [];
    for (const [bucket, cfg] of Object.entries(Api.APPROVAL_BUCKETS)) {
      for (const r of rows(data[bucket])) {
        out.push({ ...r, _bucket: bucket, _label: cfg.label, _route: cfg.route, _rpcType: cfg.rpcType, _hrTable: cfg.hrTable, _chainType: cfg.chainType });
      }
    }
    return out;
  }

  /** 核准／退回一筆。approve=false 時 reason 必填（退回原因）。
   *  回傳 null 成功，否則錯誤訊息。需要簽核人 employee id 的路由用 approverId。 */
  async decide(item: Row, approve: boolean, reason: string | null, approverId?: number): Promise<string | null> {
    const action = approve ? 'approve' : 'reject';
    const id = Number(item.id);
    let res: { data: any; error: any };
    switch (item._route) {
      case 'request':
        res = await this.rpc('liff_approve_request', { p_type: item._rpcType, p_id: id, p_action: action, p_reason: reason });
        break;
      case 'offRequest':
        res = await this.rpc('liff_approve_off_request', { p_id: id, p_action: action, p_reason: reason });
        break;
      case 'swapPeer':
        res = await this.rpc('liff_respond_shift_swap_peer', { p_swap_id: id, p_action: approve ? 'agree' : 'reject', p_reason: reason });
        break;
      case 'swapManager':
        res = await this.rpc('liff_approve_shift_swap_manager', { p_swap_id: id, p_action: action, p_reason: reason });
        break;
      case 'taskConfirm':
        // 第四參數叫 p_notes 不是 p_reason
        res = await this.rpc('liff_respond_task_confirmation', { p_id: id, p_action: action, p_notes: reason });
        break;
      case 'hrChain':
        if (approverId == null) return '尚未取得簽核人身分，請稍後再試';
        res = await supabase.rpc('hr_chain_approve', { p_table: item._hrTable, p_id: id, p_approver_id: approverId, p_action: action, p_reason: reason });
        break;
      case 'formChain':
        if (approverId == null) return '尚未取得簽核人身分，請稍後再試';
        res = await supabase.rpc('form_submission_chain_approve', { p_id: id, p_approver_id: approverId, p_action: action, p_reason: reason });
        break;
      default:
        return '不支援的單別';
    }
    if (res.error) return res.error.message ?? '處理失敗';
    if (res.data && typeof res.data === 'object' && res.data.ok === false) return String(res.data.error ?? '處理失敗');
    return null;
  }

  // ── 打卡 ────────────────────────────────────────────────────────────
  /** 打卡走 clock-in Edge Function（不是 RPC）。帶 line_user_id 就免 JWT。
   *
   *  **範圍判定在後端** —— 它會輪巡主要店 + additional_stores，GPS 不過
   *  改試門市網路 IP。前端不要自己算一份當第二真相。這裡只負責送座標、
   *  收結果並分類。
   *
   *  回傳統一成一個 outcome：
   *   - { kind:'ok', record, method, locationName, reminder }
   *   - { kind:'weakGps', reasons }      精度太差，確認後帶 force 再送
   *   - { kind:'outOfRange', reasons, authorizedStores }
   *   - { kind:'already' | 'error', message } */
  async clockPunch(opts: {
    employee?: string;
    action: 'clock_in' | 'clock_out';
    lat?: number; lng?: number; accuracy?: number;
    clockMode?: 'normal' | 'outing';
    forceWeakGps?: boolean;
  }): Promise<Row> {
    const body = {
      line_user_id: this.lineUserId,
      employee: opts.employee ?? null,
      action: opts.action,
      lat: opts.lat ?? null,
      lng: opts.lng ?? null,
      accuracy: opts.accuracy ?? null,
      ip: null,
      clock_mode: opts.clockMode ?? 'normal',
      force_weak_gps: opts.forceWeakGps ?? false,
    };
    const { data, error } = await supabase.functions.invoke('clock-in', { body });
    // functions.invoke 把非 2xx 當成錯誤丟出，細節在 error.context
    if (error) {
      let detail: any = null;
      try { detail = await (error as any).context?.json?.(); } catch {}
      const reasons: string[] = Array.isArray(detail?.reasons) ? detail.reasons : [];
      if (detail?.gps_weak) return { kind: 'weakGps', reasons, message: detail?.error };
      if (Array.isArray(detail?.authorized_stores)) {
        return { kind: 'outOfRange', reasons, authorizedStores: detail.authorized_stores, message: detail?.error };
      }
      return { kind: 'error', message: detail?.error ?? (error as any).message ?? '打卡失敗' };
    }
    return {
      kind: 'ok',
      record: data?.record,
      method: data?.method,
      locationName: data?.locationName,
      reminder: data?.reminder,
      clockMode: data?.clock_mode,
    };
  }

  /** 兩點間距離（公尺）。純顯示用 —— 讓人按下去之前先知道大概多遠，
   *  真正的範圍判定仍在後端。 */
  static distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371000;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLng = ((lng2 - lng1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  // ── 其他讀取頁 ──────────────────────────────────────────────────────
  /** 我的福利。{ ok, leave[], bonus[] } */
  async benefits(): Promise<Row | null> {
    const { data } = await this.rpc('liff_get_my_benefits');
    return data && typeof data === 'object' ? data : null;
  }

  /** 公司文件。{ ok, documents[], categories[] } */
  async documents(): Promise<{ documents: Row[]; categories: string[] }> {
    const { data } = await this.rpc('liff_list_documents');
    return {
      documents: rows(data?.documents),
      categories: Array.isArray(data?.categories) ? data.categories : [],
    };
  }

  /** 待認領的代班。欄位：absent_emp_name/shift_date/shift_label/store/reason/expires_at */
  async openCoverRequests(): Promise<Row[]> {
    return rows(await (await this.rpc('liff_list_open_cover_requests')).data);
  }

  /** 認領一筆代班。回 null 成功，否則錯誤訊息。 */
  async claimCover(id: number): Promise<string | null> {
    const { data, error } = await this.rpc('liff_claim_cover_request', { p_id: id });
    if (error) return (error as any).message ?? '認領失敗';
    if (data && typeof data === 'object' && data.ok === false) return String(data.error ?? '認領失敗');
    return null;
  }

  /** 打卡異常（月結核對）。欄位：diff_date/diff_type/expected_shift/expected_hours/
   *  actual_clock_in/actual_clock_out/message */
  async attendanceDiff(yearMonth: string): Promise<Row[]> {
    return rows(await (await this.rpc('liff_get_my_attendance_diff', { p_year_month: yearMonth })).data);
  }

  /** 我的排休申請。 */
  async listOffRequests(): Promise<Row[]> {
    return rows(await (await this.rpc('liff_list_off_requests')).data);
  }

  /** 送出一天排休。liff_insert_off_request(p_line_user_id, p_date, p_reason)。 */
  async insertOffRequest(date: string): Promise<string | null> {
    const { data, error } = await this.rpc('liff_insert_off_request', { p_date: date, p_reason: null });
    if (error) return (error as any).message ?? '送出失敗';
    if (data && typeof data === 'object' && data.error) return String(data.error);
    return null;
  }

  async deleteOffRequest(id: number): Promise<string | null> {
    const { data, error } = await this.rpc('liff_delete_off_request', { p_id: id });
    if (error) return (error as any).message ?? '刪除失敗';
    if (data && typeof data === 'object' && data.ok === false) return String(data.error ?? '刪除失敗');
    return null;
  }

  // ── 出差申請 ────────────────────────────────────────────────────────
  /** 我的出差單。liff_list_business_trips。 */
  async listBusinessTrips(): Promise<Row[]> {
    return rows(await (await this.rpc('liff_list_business_trips')).data);
  }

  /** 新增/編輯出差單。id=null 新增。payload: {destination,start_date,end_date,purpose,budget}。回 {id, error}。 */
  async upsertBusinessTrip(id: number | null, payload: Row): Promise<{ id: number | null; error: string | null }> {
    const { data, error } = await this.rpc('liff_upsert_business_trip', { p_id: id, p_payload: payload });
    if (error) return { id: null, error: (error as any).message ?? '送出失敗' };
    if (data && typeof data === 'object' && (data as any).error) return { id: null, error: String((data as any).error) };
    const rid = data && typeof data === 'object' ? Number((data as any).id) || id : (typeof data === 'number' ? data : id);
    return { id: rid, error: null };
  }

  /** 撤回出差單。 */
  async deleteBusinessTrip(id: number): Promise<string | null> {
    const { data, error } = await this.rpc('liff_delete_business_trip', { p_id: id });
    if (error) return (error as any).message ?? '撤回失敗';
    if (data && typeof data === 'object' && (data as any).ok === false) return String((data as any).error ?? '撤回失敗');
    return null;
  }

  /** 駁回後重送（重啟那一關 + 通知主管）。p_type 固定 'trip'。 */
  async resubmitTrip(id: number): Promise<string | null> {
    const { error } = await this.rpc('liff_resubmit_request', { p_type: 'trip', p_id: id, p_changes: null });
    return error ? ((error as any).message ?? '重送失敗') : null;
  }

  // ── 報帳（經常性費用・一階段直接報銷）───────────────────────────────
  /** 會計科目清單。liff_list_accounts 不吃 p_line_user_id，直接呼叫。預設只回費用類。 */
  async expenseAccounts(): Promise<Row[]> {
    const { data } = await supabase.rpc('liff_list_accounts', {});
    const all = rows(data);
    const fee = all.filter((a) => String(a.type ?? '') === '費用');
    return fee.length ? fee : all;
  }

  /** 我的報帳紀錄。liff_list_my_expenses。 */
  async listMyExpenses(): Promise<Row[]> {
    return rows(await (await this.rpc('liff_list_my_expenses')).data);
  }

  /** 幣別清單。list_currencies 不吃參數，直接呼叫。 */
  async currencies(): Promise<Row[]> {
    const { data } = await supabase.rpc('list_currencies', {});
    return rows(data).filter((c) => c.is_active !== false);
  }

  /** 新增/編輯報帳。payload: {category, amount, date, description}。回 {id, error}。 */
  async upsertExpense(id: number | null, payload: Row): Promise<{ id: number | null; error: string | null }> {
    const { data, error } = await this.rpc('liff_upsert_expense', { p_id: id, p_payload: payload });
    if (error) return { id: null, error: (error as any).message ?? '送出失敗' };
    if (data && typeof data === 'object' && (data as any).error) return { id: null, error: String((data as any).error) };
    const rid = data && typeof data === 'object' ? Number((data as any).id) || id : (typeof data === 'number' ? data : id);
    return { id: rid, error: null };
  }

  /** 上傳報帳收據到 storage(expense-receipts) → liff_set_expense_attachments 寫回。 */
  async uploadExpenseReceipts(expenseId: number, files: Attachment[]): Promise<void> {
    if (!files.length || !expenseId) return;
    const urls: string[] = [];
    for (const f of files) {
      const safe = (f.name || 'receipt').replace(/[/\?#%]+/g, '_').replace(/\s+/g, '_');
      const path = `exp-${expenseId}/${Date.now()}-${safe}`;
      const { error } = await supabase.storage.from('expense-receipts').upload(path, b64ToBytes(f.base64), {
        cacheControl: '3600', upsert: true, contentType: f.mime || 'image/jpeg',
      });
      if (!error) {
        const { data } = supabase.storage.from('expense-receipts').getPublicUrl(path);
        if (data?.publicUrl) urls.push(data.publicUrl);
      }
    }
    if (urls.length) await this.rpc('liff_set_expense_attachments', { p_id: expenseId, p_urls: urls });
  }

  /** 駁回後重送。p_type='expense'。 */
  async resubmitExpense(id: number): Promise<string | null> {
    const { error } = await this.rpc('liff_resubmit_request', { p_type: 'expense', p_id: id, p_changes: null });
    return error ? ((error as any).message ?? '重送失敗') : null;
  }

  /** 撤回報帳。liff_delete_expense。 */
  async deleteExpense(id: number): Promise<string | null> {
    const { data, error } = await this.rpc('liff_delete_expense', { p_id: id });
    if (error) return (error as any).message ?? '撤回失敗';
    if (data && typeof data === 'object' && (data as any).ok === false) return String((data as any).error ?? '撤回失敗');
    return null;
  }

  // ── 費用申請（非經常性・兩階段：申請→核准→核銷）─────────────────────
  /** 送出費用申請。payload: {is_expense,account_code,account_name,title,description,
   *  estimated_amount,currency,supplier,items,settle_assignee_id}。回 {id, auto_approved, error}。 */
  async insertExpenseRequest(payload: Row): Promise<{ id: number | null; autoApproved: boolean; error: string | null }> {
    const { data, error } = await this.rpc('liff_insert_expense_request', { p_payload: payload, p_binding_id: null });
    if (error) return { id: null, autoApproved: false, error: (error as any).message ?? '送出失敗' };
    const d = data as any;
    if (d && typeof d === 'object' && d.error) return { id: null, autoApproved: false, error: String(d.error) };
    return { id: d && typeof d === 'object' ? Number(d.id) || null : null, autoApproved: !!(d && d.auto_approved), error: null };
  }

  /** 我的費用申請。liff_list_expense_requests。 */
  async listExpenseRequests(): Promise<Row[]> {
    return rows(await (await this.rpc('liff_list_expense_requests')).data);
  }

  /** 上傳費用申請附件到 storage(attachments) → liff_insert_expense_request_attachment。 */
  async uploadExpenseRequestFiles(requestId: number, files: Attachment[], stage = 'request'): Promise<void> {
    if (!files.length || !requestId) return;
    for (const f of files) {
      const ext = (f.name.split('.').pop() || 'jpg').replace(/[^a-z0-9]/gi, '') || 'jpg';
      const path = `expense-requests/${requestId}/${stage}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
      const bytes = b64ToBytes(f.base64);
      const { error } = await supabase.storage.from('attachments').upload(path, bytes, {
        cacheControl: '3600', upsert: true, contentType: f.mime || 'image/jpeg',
      });
      if (!error) {
        await this.rpc('liff_insert_expense_request_attachment', {
          p_payload: { request_id: requestId, file_name: f.name, storage_path: path, file_size: bytes.length, file_type: f.mime || 'image/jpeg', stage },
        });
      }
    }
  }

  /** 費用申請駁回後重送。 */
  async resubmitExpenseRequest(id: number): Promise<string | null> {
    const { error } = await this.rpc('liff_resubmit_request', { p_type: 'expense_request', p_id: id, p_changes: null });
    return error ? ((error as any).message ?? '重送失敗') : null;
  }

  /** 核銷：核銷人填實際金額結案。liff_settle_expense_request(p_id, {actual_amount, notes})。 */
  async settleExpenseRequest(id: number, actualAmount: number, notes: string | null): Promise<string | null> {
    const { data, error } = await this.rpc('liff_settle_expense_request', {
      p_id: id, p_payload: { actual_amount: actualAmount, notes },
    });
    if (error) return (error as any).message ?? '核銷失敗';
    if (data && typeof data === 'object' && (data as any).ok === false) return String((data as any).error ?? '核銷失敗');
    return null;
  }

  // ── 教育訓練 ────────────────────────────────────────────────────────
  async trainingCourses(): Promise<Row[]> {
    const { data } = await this.rpc('liff_list_training_courses');
    return rows(data?.courses);
  }

  async myEnrollments(): Promise<{ enrollments: Row[]; summary: Row }> {
    const { data } = await this.rpc('liff_list_my_enrollments');
    return { enrollments: rows(data?.enrollments), summary: data?.summary ?? {} };
  }

  async enrollCourse(courseId: number): Promise<string | null> {
    const { data, error } = await this.rpc('liff_enroll_course', { p_course_id: courseId });
    if (error) return (error as any).message ?? '報名失敗';
    if (data && typeof data === 'object' && data.error) return String(data.error);
    return null;
  }

  async cancelEnrollment(enrollmentId: number): Promise<string | null> {
    const { data, error } = await this.rpc('liff_cancel_enrollment', { p_enrollment_id: enrollmentId });
    if (error) return (error as any).message ?? '取消失敗';
    if (data && typeof data === 'object' && data.error) return String(data.error);
    return null;
  }

  /** 課程內頁：章節/單元/進度/測驗繳交狀態。回 liff_lms_course_detail 的物件。 */
  async courseDetail(courseId: number): Promise<Row | null> {
    const { data } = await this.rpc('liff_lms_course_detail', { p_course_id: courseId });
    return data && typeof data === 'object' ? (data as Row) : null;
  }

  /** 標記單元完成。回 {ok, course_completed, tier} 或 error。 */
  async completeLesson(lessonId: number): Promise<Row> {
    const { data, error } = await this.rpc('liff_lms_complete_lesson', { p_lesson_id: lessonId });
    if (error) return { ok: false, error: (error as any).message ?? '操作失敗' };
    return (data && typeof data === 'object' ? data : { ok: false, error: '操作失敗' }) as Row;
  }

  /** 送出測驗（客觀題自動計分）。回 {ok, course_completed, tier}。 */
  async submitQuiz(lessonId: number, score: number, passed: boolean): Promise<Row> {
    const { data, error } = await this.rpc('liff_lms_submit_quiz', { p_lesson_id: lessonId, p_score: score, p_passed: passed });
    if (error) return { ok: false, error: (error as any).message ?? '提交失敗' };
    return (data && typeof data === 'object' ? data : { ok: false, error: '提交失敗' }) as Row;
  }

  /** 送出含申論的測驗 → 後台批閱。 */
  async submitQuizReview(lessonId: number, answers: any[], autoPoints: number, totalPoints: number): Promise<Row> {
    const { data, error } = await this.rpc('liff_lms_submit_quiz_review', {
      p_lesson_id: lessonId, p_answers: answers, p_auto_points: autoPoints, p_total_points: totalPoints,
    });
    if (error) return { ok: false, error: (error as any).message ?? '提交失敗' };
    return (data && typeof data === 'object' ? data : { ok: false, error: '提交失敗' }) as Row;
  }

  /** 繳交作業：上傳檔到 storage(lms-uploads) → liff_lms_submit_assignment。回 null 成功，否則錯誤。 */
  async submitAssignment(lessonId: number, file: Attachment): Promise<string | null> {
    try {
      const safe = (file.name || 'file').replace(/[/\?#%]+/g, '_').replace(/\s+/g, '_');
      const path = `liff/${lessonId}/${Date.now()}-${safe}`;
      const { error: upErr } = await supabase.storage.from('lms-uploads').upload(path, b64ToBytes(file.base64), {
        cacheControl: '3600', upsert: true, contentType: file.mime || 'image/jpeg',
      });
      if (upErr) return (upErr as any).message ?? '上傳失敗';
      const { data: pub } = supabase.storage.from('lms-uploads').getPublicUrl(path);
      const { data, error } = await this.rpc('liff_lms_submit_assignment', {
        p_lesson_id: lessonId, p_file_url: pub?.publicUrl ?? '', p_file_name: file.name,
      });
      if (error) return (error as any).message ?? '提交失敗';
      if (data && typeof data === 'object' && data.ok === false) return String(data.error ?? '提交失敗');
      return null;
    } catch (e: any) {
      return e?.message ?? '上傳失敗';
    }
  }

  /** 我的結業證書。 */
  async myCertificates(): Promise<Row[]> {
    const { data } = await this.rpc('liff_lms_my_certificates');
    return rows(data?.certificates);
  }

  // ── 招募 ────────────────────────────────────────────────────────────
  /** 招募 hub（面試官/招募者視角）：待打分面試 / 即將面試 / 我的候選人。 */
  async recruitmentHub(): Promise<Row | null> {
    const { data } = await this.rpc('liff_get_recruitment_hub');
    return data && typeof data === 'object' ? (data as Row) : null;
  }

  /** 面試明細 + 評核模板維度（填評核用）。回 {candidate, interview, evaluation_template, job} 或 {error}。 */
  async interviewDetail(interviewId: number): Promise<Row | null> {
    const { data } = await this.rpc('liff_get_interview_detail', { p_interview_id: interviewId });
    return data && typeof data === 'object' ? (data as Row) : null;
  }

  /** 送出面試評核。回 {ok} 或錯誤字串。 */
  async submitInterviewEval(interviewId: number, scores: Row, score: number, result: string, note: string | null): Promise<string | null> {
    const { data, error } = await this.rpc('liff_submit_interview_eval', {
      p_interview_id: interviewId, p_scores: scores, p_score: score, p_result: result, p_note: note,
    });
    if (error) return (error as any).message ?? '送出失敗';
    if (data && typeof data === 'object' && data.ok === false) return String(data.error ?? '送出失敗');
    return null;
  }

  /** 候選人明細 + 歷次面試。回 {candidate, job, evaluation_template, interviews} 或 {error}。 */
  async candidateDetail(candidateId: number): Promise<Row | null> {
    const { data } = await this.rpc('liff_get_candidate_detail', { p_candidate_id: candidateId });
    return data && typeof data === 'object' ? (data as Row) : null;
  }

  // ── 主管：團隊假勤 / 門市班表 ─────────────────────────────────────────
  /** 門市清單（下拉用）。 */
  async stores(): Promise<Row[]> {
    return rows(await (await this.rpc('liff_list_stores')).data);
  }

  /** 唯讀：某門市某期間班表（主管查看）。回班表列陣列。 */
  async storeSchedule(storeId: number, start: string, end: string): Promise<Row[]> {
    const { data } = await this.rpc('liff_view_store_schedule', { p_store_id: storeId, p_start: start, p_end: end });
    return rows(data);
  }

  // ── 換班 ────────────────────────────────────────────────────────────
  /** 某天我可以換給誰（同門市、當天也有班的同事）。 */
  async swapCandidates(date: string): Promise<Row[]> {
    return rows(await (await this.rpc('liff_list_swap_candidates', { p_date: date })).data);
  }

  /** 送出換班申請。回 null 成功，否則錯誤訊息（已中文化常見碼）。 */
  async requestShiftSwap(targetId: number, date: string, reason: string | null): Promise<string | null> {
    const { data, error } = await this.rpc('liff_request_shift_swap', {
      p_payload: { target_id: targetId, swap_date: date, reason: reason },
    });
    const code = error?.message ?? (data && data.ok === false ? data.error : null);
    if (!code) return null;
    const map: Record<string, string> = {
      TARGET_NO_SHIFT: '對方當天沒班', DIFFERENT_STORE: '不同門市，無法換班',
      DUPLICATE_PENDING_SWAP: '已有未結案的換班申請',
    };
    return map[code] ?? String(code);
  }

  // ── 主管：團隊 ──────────────────────────────────────────────────────
  /** 同機構員工清單。{ ok, list[]{id,name,position,dept,store,...} } */
  async listEmployees(): Promise<Row[]> {
    const { data } = await this.rpc('liff_list_employees');
    return rows(data?.list);
  }

  /** 薪資密碼解鎖（對齊 LIFF）：預設密碼 = 身分證末四碼，或員工自設的 PIN。
   *  驗證在後端 liff_card_my_salary_unlock，id_number 不離開伺服器。
   *  回 { ok, error?('WRONG_PIN'|'PIN_NOT_SET'|'EMPLOYEE_NOT_FOUND') }。 */
  async salaryUnlock(pin: string): Promise<{ ok: boolean; error?: string }> {
    const { data, error } = await this.rpc('liff_card_my_salary_unlock', { p_pin: pin });
    if (error) return { ok: false, error: error.message };
    const d = data as any;
    return { ok: !!d?.ok, error: d?.error };
  }

  /** 員工明細（主管查看，權限 nav.org.employees + 同組織）。不含財務/證件敏感欄位。
   *  { ok, employee:{ employee_number, employment_type, status, join_date, gender,
   *    nationality, phone, email, supervisor, emergency_name, emergency_phone, … } } */
  async employeeDetail(id: number): Promise<Row | null> {
    const { data } = await this.rpc('liff_get_employee_detail', { p_employee_id: id });
    const d = data as any;
    return d && d.ok && d.employee ? (d.employee as Row) : null;
  }

  /** 機構資訊。{ ok, name, address, tax_id, phone, logo_url } */
  async orgInfo(): Promise<Row | null> {
    const { data } = await this.rpc('liff_get_org_info');
    return data && typeof data === 'object' ? data : null;
  }

  /** 團隊某月請假。{ ok, month, leaves[] } */
  async teamLeaves(yearMonth: string): Promise<Row[]> {
    const { data } = await this.rpc('liff_list_team_leaves_in_month', { p_year_month: yearMonth });
    return rows(data?.leaves);
  }

  // ── 送單 ────────────────────────────────────────────────────────────
  /** 送出一張申請單。回傳 null 代表成功，否則是要顯示的錯誤訊息。
   *
   *  args 是該 RPC 除 p_line_user_id 外的具名參數 —— 多數是
   *  { p_payload }，但提早下班收一串獨立參數、留停多一個 p_id。
   *  業務失敗是 { ok:false, error } 不是例外，只看拋錯會把「額度不足」
   *  當成送出成功。 */
  async submitRequest(rpc: string, args: Row): Promise<string | null> {
    const { data, error } = await this.rpc(rpc, args);
    if (error) return (error as any).message ?? '送出失敗';
    if (data && typeof data === 'object' && data.ok === false) {
      return String(data.error ?? '送出失敗');
    }
    return null;
  }
}
