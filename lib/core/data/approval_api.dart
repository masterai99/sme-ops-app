import 'package:supabase_flutter/supabase_flutter.dart';

/// 待簽核單據的種類。
///
/// `bucket` 是 `liff_list_pending_approvals` 回傳物件裡的鍵，
/// `rpcType` 是送進簽核 RPC 的 `p_type`。**兩者不一定相同**，不要混用。
///
/// 特別注意叫貨：畫面上叫貨與費用是兩種單，但後端沒有 `order_request`
/// 這個型別 —— 傳進去會得到 `INVALID_TYPE`。叫貨與費用同表，靠 `doc_type`
/// 區分，簽核時一律送 `expense_request` / `expense_settle`。
enum ApprovalKind {
  leave('leaves', '請假', _Route.request, rpcType: 'leave'),
  overtime('overtimes', '加班', _Route.request, rpcType: 'overtime'),
  trip('trips', '出差', _Route.request, rpcType: 'trip'),
  correction('corrections', '補打卡', _Route.request, rpcType: 'correction'),
  expense('expenses', '經常性費用', _Route.request, rpcType: 'expense'),
  expenseRequest('expense_requests', '費用申請', _Route.request,
      rpcType: 'expense_request'),
  expenseSettle('expense_settles', '費用驗收', _Route.request,
      rpcType: 'expense_settle'),
  offRequest('off_requests', '希望休', _Route.offRequest),
  // 調撥與任務確認不在 liff_list_pending_approvals 的桶裡，各有獨立的清單 RPC。
  // bucket 留空字串當標記，[fetchPending] 另外去抓。
  goodsTransferApply('', '調撥申請', _Route.transfer),
  goodsTransferReceipt('', '調撥驗收', _Route.transfer),
  resignation('resignation_requests', '離職', _Route.hrChain, hrTable: 'resignation'),
  loa('leave_of_absence_requests', '留職停薪', _Route.hrChain, hrTable: 'loa'),
  transfer('personnel_transfer_requests', '人事異動', _Route.hrChain,
      hrTable: 'transfer'),
  headcount('headcount_requests', '人力需求', _Route.hrChain, hrTable: 'headcount'),
  formSubmission('form_submissions', '自訂表單', _Route.formChain),
  shiftSwapPeer('shift_swaps_for_peer', '換班（待我同意）', _Route.swapPeer),
  shiftSwapManager('shift_swaps_for_manager', '換班（待我核准）', _Route.swapManager),
  taskConfirmation('', '任務確認', _Route.taskConfirm);

  const ApprovalKind(this.bucket, this.label, this._route,
      {this.rpcType, this.hrTable});

  final String bucket;
  final String label;
  final _Route _route;

  /// 送進 `liff_approve_request` 的 `p_type`，僅 [_Route.request] 用得到
  final String? rpcType;

  /// 送進 `hr_chain_approve` 的 `p_table`
  final String? hrTable;

  /// 送進 `liff_get_request_chain` 的 `p_type`。
  ///
  /// 那支接受：leave / overtime / correction / trip / expense_request /
  /// expense / form_submission / resignation / loa / transfer / headcount。
  /// 不在清單內的（希望休、換班、調撥、任務確認）沒有簽核鏈可查，回 null。
  String? get chainType {
    if (this == ApprovalKind.formSubmission) return 'form_submission';
    return rpcType ?? hrTable;
  }
}

/// 簽核動作要打哪一支 RPC。七種單據走五支，不是一支。
enum _Route {
  request,
  offRequest,
  transfer,
  hrChain,
  formChain,
  swapPeer,
  swapManager,
  taskConfirm,
}

/// 一筆待我處理的事項。
///
/// 刻意不保留原始的六大分組 —— 員工不需要知道這張單屬於「人事」還是「經費」，
/// 他只需要知道有東西等他處理。分組是後台的組織方式，不是使用者的。
class PendingItem {
  const PendingItem({
    required this.kind,
    required this.id,
    required this.title,
    required this.raw,
    this.applicant,
    this.subtitle,
    this.createdAt,
    this.stepLabel,
    this.isSelfApprove = false,
  });

  final ApprovalKind kind;
  final int id;

  /// 標題：通常是申請人 + 單別
  final String title;

  /// 次要說明：日期區間、金額、事由
  final String? subtitle;

  final String? applicant;
  final DateTime? createdAt;

  /// 我在這張單裡是哪一關（後端算好的 `my_step_label`）
  final String? stepLabel;

  /// 自己送的單輪到自己簽 —— 後端會擋，畫面要先講清楚而不是讓人按了才失敗
  final bool isSelfApprove;

  final Map<String, dynamic> raw;
}

/// 簽核結果。
sealed class DecisionOutcome {
  const DecisionOutcome();
}

class DecisionOk extends DecisionOutcome {
  const DecisionOk();
}

class DecisionFailed extends DecisionOutcome {
  const DecisionFailed(this.message, {this.code});

  final String message;
  final String? code;
}

/// 待簽核的存取層。
///
/// `liff_list_pending_approvals` 一次回 16 個桶，每個桶是一種單據。
/// 這裡把它們攤平成單一清單，並把五條簽核路徑收在 [decide] 一處 ——
/// 分散在畫面層會變成每新增一種單據就要改好幾個地方。
class ApprovalApi {
  const ApprovalApi(this.lineUserId, {this.employeeId});

  final String lineUserId;

  /// `hr_chain_approve` 與 `form_submission_chain_approve` 收的是簽核人 id，
  /// 不是 line_user_id。沒有它那兩類單無法簽。
  final int? employeeId;

  SupabaseClient get _db => Supabase.instance.client;

  /// 後端回的錯誤碼 → 看得懂的話。與 LIFF `Approve.jsx#ERR_MSG` 同一套。
  static const _errMsg = <String, String>{
    'EMPLOYEE_NOT_FOUND': '找不到員工資料，請重新登入',
    'APPLICANT_NOT_FOUND': '找不到申請人',
    'ORG_MISMATCH': '不在同一組織',
    'NOT_YOUR_TURN': '目前不是輪到你簽',
    'NO_CHAIN_ATTACHED': '此申請沒掛簽核鏈，請通知管理員設定',
    'CHAIN_STEP_NOT_FOUND': '簽核鏈步驟不存在',
    'INVALID_TYPE': '單據類型錯誤',
    'INVALID_ACTION': '動作無效',
    'REASON_REQUIRED': '請填寫退回原因',
    'NOT_FOUND_OR_ALREADY_PROCESSED': '單據不存在或已被審過',
  };

  /// 待我處理的全部事項。
  ///
  /// 要打三支 RPC：主清單 16 個桶、商品調撥、任務確認。後兩者不在桶裡。
  /// 三支併發送出 —— 逐一等待會讓這頁慢上一倍，而它是開 App 最常看的畫面。
  Future<List<PendingItem>> fetchPending() async {
    final results = await Future.wait([
      _db.rpc('liff_list_pending_approvals',
          params: {'p_line_user_id': lineUserId}),
      _db.rpc('liff_list_transfer_approvals',
          params: {'p_line_user_id': lineUserId}),
      _db.rpc('liff_list_my_task_confirmations',
          params: {'p_line_user_id': lineUserId}),
    ]);

    final items = <PendingItem>[];

    // ① 主清單的 16 個桶
    final res = results[0];
    if (res is Map) {
      for (final kind in ApprovalKind.values) {
        if (kind.bucket.isEmpty) continue; // 獨立 RPC 的，下面處理
        final bucket = res[kind.bucket];
        if (bucket is! List) continue;
        for (final row in bucket) {
          final item = _toItem(kind, row);
          if (item != null) items.add(item);
        }
      }
    }

    // ② 商品調撥：平陣列，用 current_stage 分辨申請鏈或驗收鏈
    final transfers = results[1];
    if (transfers is List) {
      for (final row in transfers) {
        if (row is! Map) continue;
        final kind = row['current_stage'] == 'apply'
            ? ApprovalKind.goodsTransferApply
            : ApprovalKind.goodsTransferReceipt;
        final item = _toItem(kind, row);
        if (item != null) items.add(item);
      }
    }

    // ③ 任務確認
    final confirms = results[2];
    if (confirms is List) {
      for (final row in confirms) {
        final item = _toItem(ApprovalKind.taskConfirmation, row);
        if (item != null) items.add(item);
      }
    }

    // 最舊的排前面 —— 待簽的東西放越久越該先處理，不是越新越重要
    items.sort((a, b) {
      final x = a.createdAt, y = b.createdAt;
      if (x == null && y == null) return 0;
      if (x == null) return 1;
      if (y == null) return -1;
      return x.compareTo(y);
    });
    return items;
  }

  /// 核准或退回。
  ///
  /// [approve] 為 false 時 [reason] 必填 —— 後端也會擋，但讓人按完才被退回
  /// 是很差的體驗。
  Future<DecisionOutcome> decide(
    PendingItem item, {
    required bool approve,
    String? reason,
  }) async {
    if (!approve && (reason == null || reason.trim().isEmpty)) {
      return const DecisionFailed('請填寫退回原因', code: 'REASON_REQUIRED');
    }
    final action = approve ? 'approve' : 'reject';

    try {
      final dynamic r = switch (item.kind._route) {
        _Route.request => await _db.rpc('liff_approve_request', params: {
            'p_line_user_id': lineUserId,
            'p_type': item.kind.rpcType,
            'p_id': item.id,
            'p_action': action,
            'p_reason': reason,
          }),
        _Route.offRequest => await _db.rpc('liff_approve_off_request', params: {
            'p_line_user_id': lineUserId,
            'p_id': item.id,
            'p_action': action,
            'p_reason': reason,
          }),
        _Route.transfer => await _db.rpc('liff_approve_transfer', params: {
            'p_line_user_id': lineUserId,
            'p_id': item.id,
            'p_action': action,
            'p_reason': reason,
          }),
        _Route.hrChain => await _requireEmployee((eid) => _db.rpc(
              'hr_chain_approve',
              params: {
                'p_table': item.kind.hrTable,
                'p_id': item.id,
                'p_approver_id': eid,
                'p_action': action,
                'p_reason': reason,
              },
            )),
        _Route.formChain => await _requireEmployee((eid) => _db.rpc(
              'form_submission_chain_approve',
              params: {
                'p_id': item.id,
                'p_approver_id': eid,
                'p_action': action,
                'p_reason': reason,
              },
            )),
        // 換班的兩支動作字不同：對方同意是 agree，主管核准才是 approve
        _Route.swapPeer =>
          await _db.rpc('liff_respond_shift_swap_peer', params: {
            'p_line_user_id': lineUserId,
            'p_swap_id': item.id,
            'p_action': approve ? 'agree' : 'reject',
            'p_reason': reason,
          }),
        _Route.swapManager =>
          await _db.rpc('liff_approve_shift_swap_manager', params: {
            'p_line_user_id': lineUserId,
            'p_swap_id': item.id,
            'p_action': action,
            'p_reason': reason,
          }),
        // 這支第四個參數叫 p_notes 不是 p_reason，傳錯會被當成沒填原因
        _Route.taskConfirm =>
          await _db.rpc('liff_respond_task_confirmation', params: {
            'p_line_user_id': lineUserId,
            'p_id': item.id,
            'p_action': action,
            'p_notes': reason,
          }),
      };
      return outcomeFrom(r);
    } on PostgrestException catch (e) {
      return DecisionFailed('系統錯誤：${e.message}');
    } catch (e) {
      return DecisionFailed('簽核失敗：$e');
    }
  }

  static PendingItem? _toItem(ApprovalKind kind, dynamic row) {
    if (row is! Map) return null;
    final m = Map<String, dynamic>.from(row);
    final id = _int(m['id']);
    if (id == null) return null;
    return PendingItem(
      kind: kind,
      id: id,
      title: _title(kind, m),
      subtitle: _subtitle(kind, m),
      applicant: _applicant(m),
      createdAt: _date(m['created_at'] ?? m['applied_at']),
      stepLabel: m['my_step_label'] as String?,
      isSelfApprove: m['is_self_approve'] == true,
      raw: m,
    );
  }

  Future<dynamic> _requireEmployee(Future<dynamic> Function(int) fn) async {
    final eid = employeeId;
    if (eid == null) throw StateError('EMPLOYEE_NOT_FOUND');
    return fn(eid);
  }

  /// 這些 RPC 不靠例外表達失敗，而是回 `{ ok: false, error: 'CODE' }`。
  /// 只看有沒有丟例外會把「不是輪到你簽」當成成功。
  static DecisionOutcome outcomeFrom(dynamic r) {
    if (r is! Map) return const DecisionFailed('後端回應格式不符');
    if (r['ok'] == true) return const DecisionOk();
    final code = r['error']?.toString();
    return DecisionFailed(
      _errMsg[code] ?? '簽核失敗：${code ?? 'unknown'}',
      code: code,
    );
  }

  // ── 顯示文字 ──────────────────────────────────────────────────
  static String _title(ApprovalKind k, Map<String, dynamic> m) {
    final who = _applicant(m);
    return who == null ? k.label : '$who · ${k.label}';
  }

  static String? _applicant(Map<String, dynamic> m) {
    for (final key in ['employee_name', 'applicant_name', 'employee', 'name',
      'applicant', 'requester_name']) {
      final v = m[key];
      if (v is String && v.trim().isNotEmpty) return v.trim();
    }
    return null;
  }

  static String? _subtitle(ApprovalKind k, Map<String, dynamic> m) {
    final bits = <String>[];

    final type = m['type'] ?? m['leave_type'] ?? m['doc_type'];
    if (type is String && type.isNotEmpty && type != 'expense') bits.add(type);

    final start = _dateStr(m['start_date'] ?? m['date'] ?? m['shift_date']);
    final end = _dateStr(m['end_date']);
    if (start != null) {
      bits.add(end != null && end != start ? '$start ~ $end' : start);
    }

    final amount = m['amount'] ?? m['total_amount'];
    if (amount != null && '$amount' != '0') bits.add('NT\$ $amount');

    final hours = m['hours'];
    if (hours != null && '$hours' != '0') bits.add('$hours 小時');

    final reason = m['reason'] ?? m['title'] ?? m['note'];
    if (reason is String && reason.trim().isNotEmpty) bits.add(reason.trim());

    return bits.isEmpty ? null : bits.join(' · ');
  }

  static int? _int(dynamic v) =>
      v is int ? v : (v is num ? v.toInt() : int.tryParse('$v'));

  static DateTime? _date(dynamic v) =>
      v is String ? DateTime.tryParse(v)?.toLocal() : null;

  static String? _dateStr(dynamic v) {
    if (v is! String || v.isEmpty) return null;
    return v.length >= 10 ? v.substring(0, 10) : v;
  }
}
