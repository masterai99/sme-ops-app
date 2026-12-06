import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../auth/auth_provider.dart';
import '../auth/permissions.dart';
import 'api.dart';
import 'approval_api.dart';
import 'clock_api.dart';
import 'leave_codes.dart';

/// Demo 模式：整支 App 跑在假資料上。
///
/// 為什麼需要：登入後的畫面要有效的 LINE 綁定才進得去，開發機上沒有，
/// 而為了看一眼版面就去動正式資料庫、或拿 service_role 金鑰，代價太大。
/// 資料層本來就是靠 provider 注入的，整組換掉即可 —— App 其餘程式碼一行不改。
///
/// 啟用：`flutter run --dart-define=DEMO=true`
///
/// **不會進到正式版**：`kDemoMode` 是編譯期常數，release 建置若未帶
/// `--dart-define=DEMO=true`，這整段連同假資料都會被搖樹移除。
const kDemoMode = bool.fromEnvironment('DEMO');

/// 包上 ProviderScope；demo 模式會把資料層整組換成假的。
///
/// 回傳 Widget 而不是覆寫清單，是因為 Riverpod 3 沒有公開匯出 `Override`
/// 型別，無法宣告成函式的回傳型別。
Widget demoScope({required Widget child}) {
  if (!kDemoMode) return ProviderScope(child: child);
  return ProviderScope(
    overrides: [
    // 直接給一個已登入的身分，跳過登入頁
    lineUserIdProvider.overrideWith((_) async => 'U_demo_0000000000000000000'),
    meProvider.overrideWith((_) async => _me),
    apiProvider.overrideWith((_) => _DemoApi()),
    clockApiProvider.overrideWith((_) => _DemoClockApi()),
    approvalApiProvider.overrideWith((_) => _DemoApprovalApi()),
    permissionsProvider.overrideWith((_) async => const Permissions({
          // 給滿，才看得到主管與營運那幾層卡片
          'nav.hr', 'nav.schedule.basic', 'nav.salary.advanced',
          'nav.dashboard', 'nav.process', 'nav.org.employees',
          'nav.talent', 'nav.analytics', 'nav.crm', 'nav.inventory',
          'nav.pos', 'nav.purchase', 'nav.sales', 'nav.system',
          'nav.project.work',
          'store_audit.manage', 'collection.manage', 'repair_order.manage',
          'preorder.manage', 'renovation.manage',
        })),
    ],
    child: child,
  );
}

const _me = <String, dynamic>{
  'id': 204,
  'name': '陳怡君',
  'store': '中山店',
  'position': '店長',
  'organization_id': 1,
};

/// 今天的日期字串，讓假資料看起來永遠是「現在」。
String _d(int daysAgo) {
  final t = DateTime.now().subtract(Duration(days: daysAgo));
  return '${t.year}-${t.month.toString().padLeft(2, '0')}-'
      '${t.day.toString().padLeft(2, '0')}';
}

class _DemoApi implements Api {
  @override
  Future<Map<String, dynamic>?> me() async => _me;

  @override
  Future<Map<String, dynamic>?> todayAttendance({String? date}) async => {
        'id': 9001,
        'date': _d(0),
        'clock_in': '08:41',
        'clock_out': null,
        'status': '正常',
        'total_hours': 0,
        'clock_in_mode': 'normal',
      };

  @override
  Future<List<dynamic>> clockStores(int employeeId) async => [
        {'id': 1, 'name': '中山店', 'lat': 25.0526, 'lng': 121.5203,
          'clock_radius': 150},
      ];

  @override
  // 整個月都給，月曆才看得出形狀（連上幾天、休在哪）。
  // 只給今天一筆的假資料，等於把月曆的用處測掉了。
  Future<List<Map<String, dynamic>>> myScheduleMonth(String yearMonth) async {
    final p = yearMonth.split('-');
    final y = int.tryParse(p.first) ?? DateTime.now().year;
    final m = int.tryParse(p.last) ?? DateTime.now().month;
    final days = DateTime(y, m + 1, 0).day;
    final out = <Map<String, dynamic>>[];
    for (var d = 1; d <= days; d++) {
      final w = DateTime(y, m, d).weekday;
      if (w == 3 || w == 7) continue; // 週三、週日休
      final late = d % 3 == 0;
      out.add({
        'sched_date': '$y-${m.toString().padLeft(2, '0')}-'
            '${d.toString().padLeft(2, '0')}',
        'start_time': late ? '13:00:00' : '09:00:00',
        'end_time': late ? '22:00:00' : '18:00:00',
      });
    }
    return out;
  }

  @override
  Future<List<Map<String, dynamic>>> myLeaves() async => [
        {'id': 921, 'type': '特休', 'start_date': _d(10), 'end_date': _d(10),
          'hours': 8, 'status': '已核准'},
        {'id': 1513, 'type': '加班', 'start_date': _d(2), 'hours': 3,
          'status': '待審核'},
      ];

  @override
  // leave_type 是英文代碼，不是中文 —— 假資料若自己編一套，
  // 畫面在 demo 下看起來好好的，接上真的資料庫才發現對不上。
  Future<List<Map<String, dynamic>>> myLeaveBalances() async => [
        {'leave_type': 'annual', 'total_days': 14, 'used_days': 5.5,
          'carry_over_days': 0, 'period_start': '2026-03-01',
          'expires_at': '2027-02-28'},
        {'leave_type': 'sick', 'total_days': 30, 'used_days': 2},
        {'leave_type': 'personal', 'total_days': 14, 'used_days': 1},
        {'leave_type': 'family_care', 'total_days': 7, 'used_days': 0},
        {'leave_type': 'menstrual', 'total_days': 1, 'used_days': 0},
      ];

  @override
  Future<Map<String, dynamic>?> annualEntitlement({int? refYear}) async => {
        'ok': true,
        'ft_days': 14,
        'pt_hours': 0,
        'is_pt': false,
        'years_worked': 3,
        'ref_year': 2026,
      };

  @override
  Future<List<Map<String, dynamic>>> myAttendanceMonth(
      String yearMonth) async {
    final p = yearMonth.split('-');
    final y = int.tryParse(p.first) ?? DateTime.now().year;
    final m = int.tryParse(p.last) ?? DateTime.now().month;
    final last = DateTime.now().year == y && DateTime.now().month == m
        ? DateTime.now().day
        : DateTime(y, m + 1, 0).day;
    final out = <Map<String, dynamic>>[];
    for (var d = 1; d <= last; d++) {
      final w = DateTime(y, m, d).weekday;
      if (w == 3 || w == 7) continue;
      final late = d % 7 == 0;
      final evening = d % 3 == 0;
      out.add({
        'id': 9000 + d,
        'date': '$y-${m.toString().padLeft(2, '0')}-'
            '${d.toString().padLeft(2, '0')}',
        'clock_in': evening
            ? '13:02:00'
            : (late ? '09:14:00' : '08:51:00'),
        'clock_out': d == last ? null : (evening ? '22:05:00' : '18:07:00'),
        // 沒打下班卡就沒有工時 —— 假資料若還給 8 小時，
        // 畫面上「未打卡」旁邊配一個 8h，看起來像 bug 其實是假資料在說謊
        'total_hours': d == last ? 0 : 8,
        'is_late': late,
        'status': '正常',
        'clock_in_mode': d % 11 == 0 ? 'outing' : 'normal',
      });
    }
    return out;
  }

  @override
  Future<Map<String, dynamic>?> compTimeBalance() async => {
        'ok': true,
        'total_remaining': 14,
        'total_reserved': 4,
        'ledgers': [
          {
            'ledger_id': 1,
            'ot_date': _d(40),
            'hours': 6,
            'hours_used': 0,
            'hours_remaining': 6,
            'expires_at': _d(-18),
            'days_to_expire': 18,
          },
          {
            'ledger_id': 2,
            'ot_date': _d(12),
            'hours': 8,
            'hours_used': 0,
            'hours_remaining': 8,
            'expires_at': _d(-160),
            'days_to_expire': 160,
          },
        ],
      };

  @override
  Future<Map<String, dynamic>?> pendingApprovals() async => const {};

  @override
  Future<List<Map<String, dynamic>>> requestChain(String type, int id) async =>
      [
        // status 是英文代碼（completed / current / rejected / pending），
        // 欄位也只有 step_order/label/name/status/reject_reason。
        // 這裡原本寫中文又多塞了一個 duration_text，結果每一關都被當成
        // pending 顯示「等待中」—— 畫面是對的，是假資料在說謊。
        {
          'step_order': 1,
          'label': '門市主管',
          'name': '陳怡君',
          'status': 'completed',
        },
        {
          'step_order': 2,
          'label': '區經理',
          'name': '林世昌',
          'status': 'current',
        },
        {
          'step_order': 3,
          'label': 'HR',
          'name': '人資部',
          'status': 'pending',
        },
      ];

  @override
  Future<List<Map<String, dynamic>>> lookup(String rpc) async {
    await Future<void>.delayed(const Duration(milliseconds: 250));
    return switch (rpc) {
      'liff_list_early_leave_employees' => const [
          {'id': 204, 'name': '陳怡君'},
          {'id': 318, 'name': '王建豪'},
          {'id': 402, 'name': '林雅婷'},
        ],
      'liff_list_stores' => const [
          {'id': 1, 'name': '中山店'},
          {'id': 2, 'name': '信義店'},
          {'id': 3, 'name': '板橋店'},
        ],
      'liff_list_positions' => const [
          {'id': 1, 'name': '店員'},
          {'id': 2, 'name': '副店長'},
          {'id': 3, 'name': '店長'},
        ],
      'liff_list_departments' => const [
          {'id': 1, 'name': '營運部'},
          {'id': 2, 'name': '人資部'},
        ],
      _ => const [],
    };
  }

  /// Demo 模式送出的單。放 static 讓它跨頁面存活，
  /// 這樣「送出 → 回我的申請」看得到剛送的那筆，整條流程才驗得起來。
  static final _submitted = <Map<String, dynamic>>[];

  /// 送出的 RPC → 它會進哪個桶（對齊 liff_list_my_submissions 的分桶）
  static const _rpcBuckets = <String, String>{
    'liff_insert_leave_request': 'leaves',
    'liff_insert_overtime_request': 'overtimes',
    'liff_insert_clock_correction': 'corrections',
    'liff_insert_resignation_request': 'resignations',
    'liff_upsert_loa': 'loas',
    'liff_insert_personnel_transfer_request': 'transfers',
  };

  static const _rpcLabels = <String, String>{
    'liff_insert_leave_request': '請假',
    'liff_insert_overtime_request': '加班',
    'liff_insert_clock_correction': '補打卡',
    'liff_create_early_leave': '提早下班',
    'liff_insert_resignation_request': '離職',
    'liff_upsert_loa': '留職停薪',
    'liff_insert_personnel_transfer_request': '人事異動',
  };

  @override
  Future<String?> submitRequest(
      String rpc, Map<String, dynamic> args) async {
    await Future<void>.delayed(const Duration(milliseconds: 700));
    final payload = args['p_payload'] is Map
        ? Map<String, dynamic>.from(args['p_payload'] as Map)
        : <String, dynamic>{};
    _submitted.insert(0, {
      '_bucket': _rpcBuckets[rpc] ?? 'leaves',
      'id': 9000 + _submitted.length,
      'type': payload['type'] ?? _rpcLabels[rpc] ?? '申請',
      'start_date': payload['start_date'] ??
          payload['date'] ??
          payload['planned_resign_date'] ??
          payload['effective_date'] ??
          args['p_date'],
      'date': payload['date'] ?? args['p_date'],
      'status': '待審核',
    });
    return null;
  }

  // 真的 RPC 回的是分桶物件（leaves/overtimes/corrections…），不是陣列。
  // 這裡照同樣形狀給，攤平的邏輯才有被測到。
  Future<Map<String, dynamic>> listMySubmissionsRaw() async => {
        'leaves': [
          ..._submitted.where((r) => r['_bucket'] == 'leaves'),
          {
            'id': 921,
            'type': '特休',
            'start_date': _d(10),
            'status': '已核准',
          },
          // 真資料的 type 會回英文代碼（comp / annual），不只中文 ——
          // 放一筆進來確認顯示前有翻成中文
          {
            'id': 80,
            'type': 'comp',
            'start_date': _d(60),
            'status': '已核准',
          },
        ],
        'overtimes': [
          ..._submitted.where((r) => r['_bucket'] == 'overtimes'),
          {
            'id': 1513,
            'date': _d(2),
            'start_date': _d(2),
            'status': '簽核中',
          },
        ],
        'corrections': [
          ..._submitted.where((r) => r['_bucket'] == 'corrections'),
          {
            'id': 310,
            'date': _d(3),
            'start_date': _d(3),
            'status': '已退回',
          },
        ],
      };

  @override
  Future<List<Map<String, dynamic>>> mySubmissions() async {
    final raw = await listMySubmissionsRaw();
    final out = <Map<String, dynamic>>[];
    for (final e in Api.submissionBuckets.entries) {
      for (final row in (raw[e.key] as List? ?? const [])) {
        final m = Map<String, dynamic>.from(row as Map);
        out.add({
          ...m,
          '_type': e.value.$2,
          '_label': e.key == 'leaves' && '${m['type'] ?? ''}'.isNotEmpty
              ? leaveTypeName(m['type'])
              : e.value.$1,
        });
      }
    }
    out.sort((a, b) => '${b['start_date'] ?? b['date'] ?? ''}'
        .compareTo('${a['start_date'] ?? a['date'] ?? ''}'));
    return out;
  }

  @override
  Future<List<Map<String, dynamic>>> myPayrollRecords({int limit = 12}) async =>
      [
        {
          'id': 5001, 'pay_period': '2026-11',
          'base_salary': 38000, 'overtime_pay': 4260,
          'attendance_bonus_earned': 2000, 'meal_allowance': 2400,
          'role_allowance': 3000, 'transport_allowance': 0,
          'custom_allowances_total': 0, 'unused_leave_payout': 0,
          'gross_salary': 49660,
          'leave_deduction': 1583, 'late_deduction': 0,
          'labor_ins_employee': 1038, 'health_ins_employee': 702,
          'total_deductions': 3323, 'net_salary': 46337,
        },
        // 有資遣費與法定扣款的那種單 —— 明細最容易加不回總額的情況
        {
          'id': 5002, 'pay_period': '2026-09',
          'base_salary': 38000, 'overtime_pay': 0,
          'meal_allowance': 2400, 'role_allowance': 3000,
          'unused_leave_payout': 9120, 'unused_leave_days': 4,
          'severance_amount': 57000, 'notice_wage': 12667,
          'severance_total': 69667, 'is_final_settlement': true,
          'gross_salary': 122187,
          'labor_ins_employee': 1038, 'health_ins_employee': 702,
          'legal_deduction_total': 3000,
          'total_deductions': 4740, 'net_salary': 117447,
        },
        {
          'id': 5000, 'pay_period': '2026-10',
          'base_salary': 38000, 'overtime_pay': 2130,
          'attendance_bonus_earned': 2000, 'meal_allowance': 2400,
          'role_allowance': 3000, 'gross_salary': 47530,
          'leave_deduction': 0, 'late_deduction': 240,
          'labor_ins_employee': 1038, 'health_ins_employee': 702,
          'total_deductions': 1980, 'net_salary': 45550,
        },
      ];
}

class _DemoClockApi implements ClockApi {
  @override
  String get lineUserId => 'U_demo';

  @override
  String? get employeeName => '陳怡君';

  @override
  Future<ClockOutcome> punch({
    required ClockAction action,
    required ClockMode mode,
    double? lat,
    double? lng,
    double? accuracy,
    bool forceWeakGps = false,
  }) async {
    await Future<void>.delayed(const Duration(milliseconds: 600));
    return ClockOk(
      record: {
        'clock_in': '08:41',
        'clock_out': action == ClockAction.clockOut ? '22:03' : null,
        'status': '正常',
      },
      locationName: '中山店',
      method: mode == ClockMode.outing ? 'bypass' : 'gps',
      reminder: mode == ClockMode.outing ? '外出打卡已紀錄' : null,
    );
  }
}

class _DemoApprovalApi implements ApprovalApi {
  @override
  String get lineUserId => 'U_demo';

  @override
  int? get employeeId => 204;

  @override
  Future<List<PendingItem>> fetchPending() async {
    await Future<void>.delayed(const Duration(milliseconds: 400));
    return [
      PendingItem(
        kind: ApprovalKind.overtime,
        id: 1513,
        title: '王建豪 · 加班',
        subtitle: '${_d(2)} · 3 小時 · 盤點支援',
        applicant: '王建豪',
        createdAt: DateTime.now().subtract(const Duration(days: 2)),
        stepLabel: '門市主管',
        raw: const {},
      ),
      PendingItem(
        kind: ApprovalKind.leave,
        id: 922,
        title: '林雅婷 · 請假',
        subtitle: '特休 · ${_d(1)} ~ ${_d(0)} · 家中有事',
        applicant: '林雅婷',
        createdAt: DateTime.now().subtract(const Duration(days: 1)),
        stepLabel: '門市主管',
        raw: const {},
      ),
      PendingItem(
        kind: ApprovalKind.expenseRequest,
        id: 25,
        title: '張敏 · 費用申請',
        subtitle: 'NT\$ 12,800 · 冷氣維修',
        applicant: '張敏',
        createdAt: DateTime.now().subtract(const Duration(hours: 5)),
        stepLabel: '區經理',
        raw: const {},
      ),
      PendingItem(
        kind: ApprovalKind.correction,
        id: 310,
        title: '陳怡君 · 補打卡',
        subtitle: '${_d(3)} · 忘記打下班卡',
        applicant: '陳怡君',
        createdAt: DateTime.now().subtract(const Duration(days: 3)),
        stepLabel: '門市主管',
        isSelfApprove: true,
        raw: const {},
      ),
    ];
  }

  @override
  Future<DecisionOutcome> decide(
    PendingItem item, {
    required bool approve,
    String? reason,
  }) async {
    if (!approve && (reason == null || reason.trim().isEmpty)) {
      return const DecisionFailed('請填寫退回原因', code: 'REASON_REQUIRED');
    }
    await Future<void>.delayed(const Duration(milliseconds: 500));
    return const DecisionOk();
  }
}
