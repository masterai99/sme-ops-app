import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sme_ops_app/core/auth/line_login.dart';

/// error code 取自 LINE 官方 SDK：iOS 與 Android 兩邊不一致，
/// 所以這裡兩種寫法都要測得過。
void main() {
  LineLoginOutcome map(String code, [String? message]) =>
      LineLogin.outcomeFromPlatformError(
          PlatformException(code: code, message: message));

  group('LINE 登入失敗的對應', () {
    test('使用者取消不算錯誤 —— 不可跳紅字', () {
      // iOS 回 CANCEL，Android 回 USER_CANCEL，大小寫也不保證
      expect(map('CANCEL'), isA<LineLoginCancelled>());
      expect(map('USER_CANCEL'), isA<LineLoginCancelled>());
      expect(map('cancel'), isA<LineLoginCancelled>());
    });

    test('授權畫面起不來 → 指向「沒裝 LINE 或 channel 設定有誤」', () {
      final o = map('AUTHENTICATION_AGENT_ERROR');
      expect(o, isA<LineLoginFailed>());
      final f = o as LineLoginFailed;
      expect(f.message, contains('LINE'));
      // 原始錯誤要留著，但不混進給使用者看的那句
      expect(f.detail, contains('AUTHENTICATION_AGENT_ERROR'));
      expect(f.message, isNot(contains('AUTHENTICATION_AGENT_ERROR')));
    });

    test('網路問題講網路，不要叫人去找管理員', () {
      final o = map('NETWORK_ERROR') as LineLoginFailed;
      expect(o.message, contains('網路'));
    });

    test('沒見過的錯誤 → 通用訊息，但細節留給工程師', () {
      final o = map('SOMETHING_NEW', 'whatever') as LineLoginFailed;
      expect(o.message, isNotEmpty);
      expect(o.detail, contains('SOMETHING_NEW'));
    });

    test('message 為 null 也不能炸', () {
      expect(() => map('WHATEVER'), returnsNormally);
    });
  });

  group('channel 設定', () {
    test('沿用 LIFF 所屬的 channel，不是另開的', () {
      // LIFF ID 2012816064-s5kaIH7X 的前半段即為此 channel ID。
      // 這條測試是防呆：換成別的 channel 會讓既有員工綁定全部失效。
      expect(lineChannelId, '2012816064');
    });
  });
}
