import 'package:supabase_flutter/supabase_flutter.dart';

import 'leave_codes.dart';

/// 後端存取層 —— 直接沿用現行 `liff_*` RPC，不另造一套。
///
/// 那些 RPC 的業務邏輯（假別額度、班表淨工時、簽核鏈解析、軟刪過濾）是長期
/// 累積調校出來的，重寫等於重踩一次坑。App 與 LIFF 共用同一組，行為必然一致。
///
/// 每支 RPC 第一個參數都是 `p_line_user_id`，由 [SessionStore] 提供。
class Api {
  Api(this._lineUserId);

  final String _lineUserId;

  SupabaseClient get _db => Supabase.instance.client;

  Future<dynamic> _rpc(String fn, [Map<String, dynamic>? args]) {
    return _db.rpc(fn, params: {'p_line_user_id': _lineUserId, ...?args});
  }

  // ── 身分 ───────────────────────────────────────────────────────────
  Future<Map<String, dynamic>?> me() async {
    final r = await _rpc('liff_get_employee_by_line_user');
    return r is Map<String, dynamic> ? r : null;
  }

  // ── 打卡 ───────────────────────────────────────────────────────────
  /// 出勤「工作日」：凌晨 6 點前算前一天。
  ///
  /// 夜班跨午夜，若用日曆日查，午夜後會查不到那筆已開的上班卡，畫面會誤顯示
  /// 「上班打卡」，使用者按下去就生出一筆空紀錄。與 LIFF `Clock.jsx#workDay`
  /// 同一套；6 點這個界線後端也可由 `organizations.settings.day_boundary_hour`
  /// 調整，此處取預設值即可（判錯只影響畫面，實際歸屬仍由後端決定）。
  static String workDay([DateTime? now]) {
    final tw = (now ?? DateTime.now().toUtc())
        .toUtc()
        .add(const Duration(hours: 8));
    final d = tw.hour < 6 ? tw.subtract(const Duration(days: 1)) : tw;
    return '${d.year.toString().padLeft(4, '0')}-'
        '${d.month.toString().padLeft(2, '0')}-'
        '${d.day.toString().padLeft(2, '0')}';
  }

  /// 今日打卡紀錄。
  ///
  /// `liff_get_today_attendance` 是 `RETURNS SETOF attendance_records`，
  /// 回傳陣列而非單一物件；沒打卡的日子是空陣列。
  Future<Map<String, dynamic>?> todayAttendance({String? date}) async {
    final r = await _rpc('liff_get_today_attendance', {
      'p_date': date ?? workDay(),
    });
    if (r is List && r.isNotEmpty && r.first is Map) {
      return Map<String, dynamic>.from(r.first as Map);
    }
    return null;
  }

  /// 可打卡的門市清單（含座標與允許半徑）。
  ///
  /// 這支收的是 `p_employee_id`，不是 `p_line_user_id` —— 不能走 [_rpc]。
  Future<List<dynamic>> clockStores(int employeeId) async {
    final r = await _db.rpc('liff_get_stores_for_employee',
        params: {'p_employee_id': employeeId});
    return r is List ? r : const [];
  }

  // ── 班表 ───────────────────────────────────────────────────────────
  /// 某月班表。參數名是 `p_year_month`（YYYY-MM），且為 `RETURNS TABLE` → 陣列。
  Future<List<Map<String, dynamic>>> myScheduleMonth(String yearMonth) async {
    final r = await _rpc('liff_get_my_schedule_month', {
      'p_year_month': yearMonth,
    });
    return _rows(r);
  }

  // ── 請假 ───────────────────────────────────────────────────────────
  Future<List<Map<String, dynamic>>> myLeaves() async {
    return _rows(await _rpc('liff_list_leave_requests'));
  }

  /// 假別餘額。`RETURNS TABLE` → 陣列，一個假別一列。
  Future<List<Map<String, dynamic>>> myLeaveBalances() async {
    return _rows(await _rpc('liff_get_my_leave_balances'));
  }

  /// 特休額度（§38 單一真相）。
  ///
  /// **不要自己從 `leave_balances` 加減算特休。** 那張表的 annual 欄位可能是
  /// 舊週年期的殘留，真正的額度由這支依到職日與週年期算出來；
  /// 網頁版與 LIFF 都以它為準，App 自己算一套就會出現三個不同的數字。
  ///
  /// 回 `{ok, ft_days, pt_hours, is_pt, years_worked, ref_year, ...}`。
  Future<Map<String, dynamic>?> annualEntitlement({int? refYear}) async {
    final r = await _rpc('liff_leave_annual_entitlement', {
      'p_ref_year': refYear,
    });
    return r is Map ? Map<String, dynamic>.from(r) : null;
  }

  /// 某月的打卡紀錄。`RETURNS SETOF attendance_records` → 陣列。
  Future<List<Map<String, dynamic>>> myAttendanceMonth(String yearMonth) async {
    return _rows(await _rpc('liff_get_my_attendance_month', {
      'p_year_month': yearMonth,
    }));
  }

  /// 補休餘額。回 `{ok, total_remaining, total_reserved, ledgers}`。
  ///
  /// 補休是一筆一筆有到期日的（`ledgers`），不是單一數字 ——
  /// 只顯示總額，員工就不會知道哪一筆快過期。
  Future<Map<String, dynamic>?> compTimeBalance() async {
    final r = await _rpc('liff_get_my_comp_time_balance');
    return r is Map ? Map<String, dynamic>.from(r) : null;
  }

  // ── 簽核 ───────────────────────────────────────────────────────────
  /// 待簽核。這支是 `json_build_object`，回物件（內含各類單據的桶）。
  Future<Map<String, dynamic>?> pendingApprovals() async {
    final r = await _rpc('liff_list_pending_approvals');
    return r is Map ? Map<String, dynamic>.from(r) : null;
  }

  // ── 簽核鏈 ─────────────────────────────────────────────────────────
  /// 一張單的完整簽核鏈：每一關是誰、狀態、花多久、駁回原因。
  ///
  /// 這支不收 line_user_id —— 收的是單別與單號。
  Future<List<Map<String, dynamic>>> requestChain(String type, int id) async {
    final r = await _db.rpc('liff_get_request_chain',
        params: {'p_type': type, 'p_id': id});
    if (r is List) return _rows(r);
    if (r is Map && r['steps'] is List) return _rows(r['steps']);
    return const [];
  }

  /// 單據桶名 → (顯示名稱, `liff_get_request_chain` 吃的 type)。
  ///
  /// 桶名是對 live DB 實測出來的，不是猜的。
  static const submissionBuckets = <String, (String, String)>{
    'leaves': ('請假', 'leave'),
    'overtimes': ('加班', 'overtime'),
    'corrections': ('補打卡', 'correction'),
    'trips': ('出差', 'trip'),
    'expenses': ('經常性費用', 'expense'),
    'expense_requests': ('費用申請', 'expense_request'),
    'form_submissions': ('自訂表單', 'form_submission'),
    'resignations': ('離職', 'resignation'),
    'loas': ('留職停薪', 'loa'),
    'transfers': ('人事異動', 'transfer'),
    'headcounts': ('人力需求', 'headcount'),
  };

  /// 我送出過的單與目前進度。一般員工的「通知」頁主要看這個 ——
  /// 他們沒有簽核權，待我處理永遠是空的。
  ///
  /// **這支回的是分桶物件，不是陣列**（leaves / overtimes / corrections …
  /// 共 11 個桶），跟 `liff_list_pending_approvals` 同一個形狀。
  /// 當成陣列解會永遠拿到空清單，而且不會報任何錯 —— 畫面只是一直空著。
  ///
  /// 攤平時補上 `_type`（簽核鏈用）與 `_label`（顯示用），
  /// 讓畫面不必從中文字串反推是哪種單。
  Future<List<Map<String, dynamic>>> mySubmissions() async {
    final r = await _rpc('liff_list_my_submissions');
    if (r is List) return _rows(r); // 舊版若回裸陣列仍相容
    if (r is! Map) return const [];

    final out = <Map<String, dynamic>>[];
    for (final e in submissionBuckets.entries) {
      for (final row in _rows(r[e.key])) {
        out.add({...row, '_type': e.value.$2, '_label': _label(e, row)});
      }
    }
    // 新的排前面。各桶各自有序，合起來就亂了。
    out.sort((a, b) => _sortKey(b).compareTo(_sortKey(a)));
    return out;
  }

  /// 顯示名稱。請假用假別（特休／病假…）比「請假」具體；
  /// 其他桶一律用桶名 —— 例如補打卡的 `type` 是英文代碼 `clock_in`，
  /// 一律拿 `type` 來顯示就會在清單上看到「clock_in #310」。
  static String _label(
      MapEntry<String, (String, String)> e, Map<String, dynamic> row) {
    if (e.key == 'leaves') {
      final t = '${row['type'] ?? ''}'.trim();
      // type 會中英混用（特休 / annual / comp）→ 一律過代碼表翻成中文
      if (t.isNotEmpty && t != 'null') return leaveTypeName(t);
    }
    return e.value.$1;
  }

  static String _sortKey(Map<String, dynamic> r) {
    for (final k in const ['created_at', 'start_date', 'date', 'effective_date']) {
      final v = '${r[k] ?? ''}';
      if (v.isNotEmpty && v != 'null') return v;
    }
    return '';
  }

  // ── 薪資 ───────────────────────────────────────────────────────────
  /// 薪資紀錄。
  ///
  /// 這支回的是 `{ ok, error, records }` 信封而不是裸陣列 —— 直接當陣列解
  /// 會永遠拿到空清單，而且不會報任何錯。查無員工時 ok 為 false。
  Future<List<Map<String, dynamic>>> myPayrollRecords({int limit = 12}) async {
    final r = await _rpc('liff_get_my_payroll_records', {'p_limit': limit});
    if (r is! Map || r['ok'] != true) return const [];
    return _rows(r['records']);
  }

  // ── 送單 ───────────────────────────────────────────────────────────
  /// 下拉選項（門市、職位、部門、可登記的員工…）。
  ///
  /// 這幾支的形狀一致：`(p_line_user_id)` 進、一個陣列出，
  /// 所以表單引擎只要給 RPC 名稱就能長出選單。
  Future<List<Map<String, dynamic>>> lookup(String rpc) async {
    return _rows(await _rpc(rpc));
  }

  /// 送出一張申請單。回傳 null 代表成功，否則是要顯示給使用者的錯誤訊息。
  ///
  /// [args] 是該 RPC 除 `p_line_user_id` 以外的具名參數。多數 `liff_insert_*`
  /// 是 `(p_line_user_id, p_payload)`，但不是全部 —— 提早下班收的是一串
  /// `p_employee_id/p_date/...`，留停還多一個 `p_id`。所以這裡收的是參數本身，
  /// 由各單據的定義決定要怎麼包；假設大家長一樣只會在送出時才炸。
  ///
  /// 業務失敗（額度不足、超過上限）是 `{ok:false,error}` 而**不是**例外 ——
  /// 只看有沒有拋錯會把「特休不夠」當成送出成功，單卻沒進去。
  Future<String?> submitRequest(
      String rpc, Map<String, dynamic> args) async {
    try {
      final r = await _rpc(rpc, args);
      if (r is Map && r['ok'] == false) {
        return '${r['error'] ?? '送出失敗'}';
      }
      return null;
    } on PostgrestException catch (e) {
      return e.message;
    } catch (e) {
      return '送出失敗：$e';
    }
  }

  /// RPC 回傳的列陣列統一轉型；非陣列（含 null）一律視為空，不讓型別錯誤傳到畫面。
  static List<Map<String, dynamic>> _rows(dynamic r) {
    if (r is! List) return const [];
    return r
        .whereType<Map>()
        .map((e) => Map<String, dynamic>.from(e))
        .toList(growable: false);
  }
}
