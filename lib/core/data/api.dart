import 'package:supabase_flutter/supabase_flutter.dart';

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
  /// 今日打卡狀態（上下班時間、排班、門市）。
  Future<Map<String, dynamic>?> todayAttendance() async {
    final r = await _rpc('liff_get_today_attendance');
    return r is Map<String, dynamic> ? r : null;
  }

  /// 可打卡的門市清單（含座標與允許半徑）。
  Future<List<dynamic>> clockStores() async {
    final r = await _rpc('liff_get_stores_for_employee');
    return r is List ? r : const [];
  }

  // ── 班表 ───────────────────────────────────────────────────────────
  Future<Map<String, dynamic>?> myScheduleMonth(String ym) async {
    final r = await _rpc('liff_get_my_schedule_month', {'p_month': ym});
    return r is Map<String, dynamic> ? r : null;
  }

  // ── 請假 ───────────────────────────────────────────────────────────
  Future<List<dynamic>> myLeaves() async {
    final r = await _rpc('liff_list_leave_requests');
    return r is List ? r : const [];
  }

  Future<Map<String, dynamic>?> myLeaveBalances() async {
    final r = await _rpc('liff_get_my_leave_balances');
    return r is Map<String, dynamic> ? r : null;
  }

  // ── 簽核 ───────────────────────────────────────────────────────────
  Future<Map<String, dynamic>?> pendingApprovals() async {
    final r = await _rpc('liff_list_pending_approvals');
    return r is Map<String, dynamic> ? r : null;
  }

  // ── 薪資 ───────────────────────────────────────────────────────────
  Future<List<dynamic>> myPayrollRecords() async {
    final r = await _rpc('liff_get_my_payroll_records');
    return r is List ? r : const [];
  }
}
