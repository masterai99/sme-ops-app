import 'package:local_auth/local_auth.dart';

/// 解鎖結果。
enum UnlockResult {
  ok,

  /// 使用者取消或被系統中斷 —— 不是錯誤，畫面不該跳紅字
  cancelled,

  /// 裝置沒有設定任何鎖（指紋、臉、PIN、圖形）
  notEnrolled,

  /// 裝置不支援，或硬體暫時不可用
  unavailable,

  /// 連續失敗被鎖住，要等一下或改用密碼
  lockedOut,

  failed;

  String? get message => switch (this) {
        ok || cancelled => null,
        notEnrolled => '這支手機還沒設定螢幕鎖或生物辨識。\n'
            '請先到系統設定建立，才能用它保護薪資資料。',
        unavailable => '這支手機目前無法使用生物辨識。',
        lockedOut => '驗證失敗太多次被暫時鎖住，請稍後再試或改用螢幕鎖密碼。',
        failed => '驗證沒有通過，請再試一次。',
      };
}

/// 生物辨識。
///
/// 用來取代 LIFF 的 4~6 位數字密碼：不用記、不會被旁邊的人看到、
/// 也沒有重設流程。這是原生才做得到的事。
///
/// 注意：這層只保護「畫面」。薪資資料本身的權限仍由後端 RPC 決定 ——
/// 生物辨識不是授權，只是避免肩窺。
class Biometric {
  const Biometric();

  static final _auth = LocalAuthentication();

  Future<UnlockResult> unlock({String reason = '驗證身分以查看薪資'}) async {
    try {
      if (!await _auth.isDeviceSupported()) return UnlockResult.unavailable;

      // biometricOnly: false —— 只設了 PIN／圖形鎖的人也要能用，
      // 否則一部分員工會完全打不開薪資頁。
      final ok = await _auth.authenticate(
        localizedReason: reason,
        biometricOnly: false,
        sensitiveTransaction: true,
      );
      return ok ? UnlockResult.ok : UnlockResult.cancelled;
    } on LocalAuthException catch (e) {
      return fromCode(e.code);
    } catch (_) {
      return UnlockResult.failed;
    }
  }

  /// local_auth 3.x 的錯誤碼 → 使用者看得懂的結果。
  /// 公開是為了能單獨測試 —— 取消不可被當成錯誤是這裡最要緊的事。
  static UnlockResult fromCode(LocalAuthExceptionCode code) =>
      switch (code) {
        LocalAuthExceptionCode.userCanceled ||
        LocalAuthExceptionCode.systemCanceled ||
        LocalAuthExceptionCode.userRequestedFallback ||
        LocalAuthExceptionCode.timeout =>
          UnlockResult.cancelled,
        LocalAuthExceptionCode.noCredentialsSet ||
        LocalAuthExceptionCode.noBiometricsEnrolled =>
          UnlockResult.notEnrolled,
        LocalAuthExceptionCode.noBiometricHardware ||
        LocalAuthExceptionCode.biometricHardwareTemporarilyUnavailable ||
        LocalAuthExceptionCode.uiUnavailable =>
          UnlockResult.unavailable,
        LocalAuthExceptionCode.temporaryLockout ||
        LocalAuthExceptionCode.biometricLockout =>
          UnlockResult.lockedOut,
        _ => UnlockResult.failed,
      };
}
