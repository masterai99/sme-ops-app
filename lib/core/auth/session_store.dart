import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// LINE 身分的安全儲存。
///
/// 信任模型與現行 LIFF 相同 —— 後端 `liff_*` RPC 以 `p_line_user_id` 認人，
/// 因此 App 登入一次後把該 id 收進 Keychain / Keystore，之後以生物辨識解鎖即可，
/// 不必每次重新走 LINE 授權。
///
/// 後續（v1.1）會改為搭配 `app_device_sessions` 表 + Edge Function 驗 LINE token，
/// 屆時這裡改存可撤銷的 session token，介面維持不變。
class SessionStore {
  static const _kLineUserId = 'line_user_id';
  static const _kDisplayName = 'line_display_name';
  static const _kBiometric = 'biometric_enabled';

  const SessionStore(this._storage);

  final FlutterSecureStorage _storage;

  /// Android 預設即為 AES-GCM 加密 + RSA 金鑰包裝（11.x 起內建，無需額外開關）；
  /// iOS 走 Keychain，限定本機且需首次解鎖後才可存取。
  factory SessionStore.standard() => const SessionStore(
        FlutterSecureStorage(
          iOptions: IOSOptions(
            accessibility: KeychainAccessibility.first_unlock_this_device,
          ),
        ),
      );

  /// 讀取已登入的身分。
  ///
  /// 加逾時是因為 Android Keystore 並非總是可靠 —— 部分機型、模擬器、
  /// 系統更新後的首次開機都可能讓它卡住不回。沒有逾時的話整個 App 會停在
  /// 啟動畫面而使用者沒有任何出路。讀不到就當成未登入，至少還能重新登入。
  Future<String?> readLineUserId() => _read(_kLineUserId);

  Future<String?> readDisplayName() => _read(_kDisplayName);

  Future<String?> _read(String key) async {
    try {
      return await _storage.read(key: key).timeout(_readTimeout);
    } catch (_) {
      return null;
    }
  }

  static const _readTimeout = Duration(seconds: 5);

  Future<void> save({required String lineUserId, String? displayName}) async {
    await _storage.write(key: _kLineUserId, value: lineUserId);
    if (displayName != null) {
      await _storage.write(key: _kDisplayName, value: displayName);
    }
  }

  Future<bool> biometricEnabled() async =>
      await _storage.read(key: _kBiometric) == '1';

  Future<void> setBiometricEnabled(bool on) =>
      _storage.write(key: _kBiometric, value: on ? '1' : '0');

  /// 登出：清掉所有本機身分資料。
  Future<void> clear() async {
    await _storage.delete(key: _kLineUserId);
    await _storage.delete(key: _kDisplayName);
    await _storage.delete(key: _kBiometric);
  }
}
