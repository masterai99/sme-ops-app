import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../data/api.dart';
import '../data/approval_api.dart';
import '../data/clock_api.dart';
import '../location/location_service.dart';
import 'line_login.dart';
import 'permissions.dart';
import 'session_store.dart';

final sessionStoreProvider = Provider<SessionStore>((_) => SessionStore.standard());

/// 已登入的 LINE 身分；null 表示尚未綁定。
/// 載入期間為 [AsyncLoading]，router 會停在啟動畫面避免誤導向登入頁。
final lineUserIdProvider = FutureProvider<String?>((ref) async {
  return ref.watch(sessionStoreProvider).readLineUserId();
});

/// 後端存取層。未登入時為 null。
final apiProvider = Provider<Api?>((ref) {
  final id = ref.watch(lineUserIdProvider).value;
  return (id == null || id.isEmpty) ? null : Api(id);
});

/// 目前登入者的員工資料（姓名、門市、職稱…）。
final meProvider = FutureProvider<Map<String, dynamic>?>((ref) async {
  final api = ref.watch(apiProvider);
  if (api == null) return null;
  return api.me();
});

/// 目前登入者生效的權限碼。導覽與功能入口一律由它決定。
///
/// 失敗時回空集合而非拋錯 —— 權限讀不到就少顯示幾個入口，
/// 不該讓整個 App 打不開。
final permissionsProvider = FutureProvider<Permissions>((ref) async {
  final id = ref.watch(lineUserIdProvider).value;
  if (id == null || id.isEmpty) return Permissions.empty;
  try {
    return await PermissionApi(id).fetch();
  } catch (_) {
    return Permissions.empty;
  }
});

/// 待簽核存取層。
///
/// 其中兩類單據（HR 異動、自訂表單）的 RPC 收的是簽核人 employee id 而非
/// line_user_id，所以要等 [meProvider] 載到才完整 —— 在那之前仍可讀清單，
/// 只有那兩類的簽核動作會擋下並提示。
final approvalApiProvider = Provider<ApprovalApi?>((ref) {
  final id = ref.watch(lineUserIdProvider).value;
  if (id == null || id.isEmpty) return null;
  final me = ref.watch(meProvider).value;
  return ApprovalApi(id, employeeId: (me?['id'] as num?)?.toInt());
});

/// 定位服務。做成 provider 是為了能在 demo 模式換成假的 ——
/// 模擬器拿不到有意義的座標，不換掉就永遠看不到「距門市幾公尺」長什麼樣。
final locationServiceProvider =
    Provider<LocationService>((_) => const LocationService());

/// 打卡專用存取層（走 `clock-in` Edge Function，不是 RPC）。
///
/// 後端以 line_user_id 認人，employee 名稱只是備援比對路徑，沒載到也能打。
final clockApiProvider = Provider<ClockApi?>((ref) {
  final id = ref.watch(lineUserIdProvider).value;
  if (id == null || id.isEmpty) return null;
  final me = ref.watch(meProvider).value;
  return ClockApi(lineUserId: id, employeeName: me?['name'] as String?);
});

/// 登入／登出動作。
class AuthController {
  AuthController(this._ref);

  final Ref _ref;

  Future<void> signIn({required String lineUserId, String? displayName}) async {
    await _ref
        .read(sessionStoreProvider)
        .save(lineUserId: lineUserId, displayName: displayName);
    _ref.invalidate(lineUserIdProvider);
  }

  /// 登出。
  ///
  /// 本機身分與 LINE 的 token 都要清。只清本機的話，下次按「使用 LINE 登入」
  /// 會直接沿用同一個已授權帳號 —— 想換人登入的人會以為按了沒反應。
  Future<void> signOut() async {
    await const LineLogin().logout();
    await _ref.read(sessionStoreProvider).clear();
    _ref.invalidate(lineUserIdProvider);
  }
}

final authControllerProvider = Provider<AuthController>(AuthController.new);
