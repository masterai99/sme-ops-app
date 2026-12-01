import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../data/api.dart';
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

  Future<void> signOut() async {
    await _ref.read(sessionStoreProvider).clear();
    _ref.invalidate(lineUserIdProvider);
  }
}

final authControllerProvider = Provider<AuthController>(AuthController.new);
