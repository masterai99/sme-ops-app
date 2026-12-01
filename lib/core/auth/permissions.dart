import 'package:supabase_flutter/supabase_flutter.dart';

/// 目前登入者生效的權限碼。
///
/// App 要涵蓋全部權限等級，所以導覽必須是**權限驅動**而不是每個角色寫一套
/// 畫面 —— 一人多職（店長兼稽核、主管兼業務）在角色制下會卡死，
/// 權限制則是自動疊加。
///
/// 入口一律用 ERP 既有的 `nav.*` 權限碼判定，不另立一套。管理員在 ERP
/// 調整權限時 App 自動跟著變；若 App 自己定義一組，兩邊遲早分歧。
class Permissions {
  const Permissions(this._codes, {this.complete = true});

  final Set<String> _codes;

  /// 是否取得完整清單。批次 RPC 不可用而退回逐碼查時為 false ——
  /// 此時只知道少數幾個碼，不能把「沒查到」當成「沒權限」。
  final bool complete;

  static const empty = Permissions(<String>{}, complete: false);

  bool has(String code) => _codes.contains(code);

  bool hasAny(Iterable<String> codes) => codes.any(has);

  int get length => _codes.length;

  @override
  String toString() => 'Permissions(${_codes.length} codes, complete=$complete)';
}

/// 權限查詢。
class PermissionApi {
  const PermissionApi(this.lineUserId);

  final String lineUserId;

  SupabaseClient get _db => Supabase.instance.client;

  /// 退回逐碼查時至少要問到的碼。
  ///
  /// 只涵蓋目前 App 已有畫面的入口 —— 問一堆還沒做的入口只是浪費往返。
  /// 每新增一個畫面就要把它的碼加進來。
  static const _fallbackCodes = <String>[
    'nav.hr',
    'nav.schedule.basic',
    'nav.salary.basic',
    'nav.dashboard',
    'nav.process',
    'store_audit.manage',
    'collection.manage',
    'repair_order.manage',
    'preorder.manage',
    'renovation.manage',
  ];

  Future<Permissions> fetch() async {
    // 先試一次取回全部
    try {
      final r = await _db
          .rpc('liff_my_permissions', params: {'p_line_user_id': lineUserId});
      if (r is List) {
        final codes = <String>{};
        for (final row in r) {
          if (row is Map && row['code'] is String) {
            codes.add(row['code'] as String);
          } else if (row is String) {
            codes.add(row);
          }
        }
        return Permissions(codes);
      }
    } catch (_) {
      // 函式尚未部署到這個資料庫 → 退回逐碼查，不要讓整個導覽掛掉
    }
    return _fetchOneByOne();
  }

  /// 逐碼查。往返次數等於碼數，所以清單刻意維持最小。
  Future<Permissions> _fetchOneByOne() async {
    final results = await Future.wait(
      _fallbackCodes.map((code) async {
        try {
          final r = await _db.rpc('liff_has_permission',
              params: {'p_line_user_id': lineUserId, 'p_perm_code': code});
          return r == true ? code : null;
        } catch (_) {
          return null;
        }
      }),
    );
    return Permissions(
      results.whereType<String>().toSet(),
      complete: false,
    );
  }
}
