import 'package:flutter_test/flutter_test.dart';
import 'package:local_auth/local_auth.dart';
import 'package:sme_ops_app/core/auth/biometric.dart';

void main() {
  group('生物辨識錯誤對應', () {
    test('取消不是錯誤 —— 不可跳紅字', () {
      for (final c in const [
        LocalAuthExceptionCode.userCanceled,
        LocalAuthExceptionCode.systemCanceled,
        LocalAuthExceptionCode.userRequestedFallback,
        LocalAuthExceptionCode.timeout,
      ]) {
        expect(Biometric.fromCode(c), UnlockResult.cancelled, reason: '$c');
        expect(UnlockResult.cancelled.message, isNull);
      }
    });

    test('沒設螢幕鎖 → 指引去設定，而不是「驗證失敗」', () {
      for (final c in const [
        LocalAuthExceptionCode.noCredentialsSet,
        LocalAuthExceptionCode.noBiometricsEnrolled,
      ]) {
        expect(Biometric.fromCode(c), UnlockResult.notEnrolled);
      }
      expect(UnlockResult.notEnrolled.message, contains('設定'));
    });

    test('硬體問題與鎖定要分開 —— 使用者的下一步不同', () {
      expect(Biometric.fromCode(LocalAuthExceptionCode.noBiometricHardware),
          UnlockResult.unavailable);
      expect(Biometric.fromCode(LocalAuthExceptionCode.biometricLockout),
          UnlockResult.lockedOut);
      expect(UnlockResult.lockedOut.message, contains('稍後'));
    });

    test('每個錯誤碼都要有對應，不能有漏網的', () {
      for (final c in LocalAuthExceptionCode.values) {
        expect(() => Biometric.fromCode(c), returnsNormally, reason: '$c');
      }
    });

    test('成功與取消不該有訊息，其餘都要有', () {
      for (final r in UnlockResult.values) {
        final hasMsg = r.message != null;
        final shouldHave = r != UnlockResult.ok && r != UnlockResult.cancelled;
        expect(hasMsg, shouldHave, reason: '$r');
      }
    });
  });
}
