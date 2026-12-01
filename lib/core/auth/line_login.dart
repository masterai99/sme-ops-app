import 'package:flutter/services.dart';
import 'package:flutter_line_sdk/flutter_line_sdk.dart';

/// LINE Login channel ID。
///
/// 就是現行 LIFF 所屬的那個 channel —— LIFF ID `2012816064-s5kaIH7X` 的前半段。
///
/// **不要另開新 channel。** LINE 的 user ID 是綁 provider 的，換了 provider，
/// 同一個人拿到的 id 會不一樣，`employee_line_accounts` 既有的綁定會全部對不上。
const lineChannelId = String.fromEnvironment(
  'LINE_CHANNEL_ID',
  defaultValue: '2012816064',
);

/// LINE 登入結果。
sealed class LineLoginOutcome {
  const LineLoginOutcome();
}

class LineLoginOk extends LineLoginOutcome {
  const LineLoginOk({required this.userId, this.displayName});

  final String userId;
  final String? displayName;
}

/// 使用者自己按了取消 —— 不是錯誤，畫面不該跳紅字。
class LineLoginCancelled extends LineLoginOutcome {
  const LineLoginCancelled();
}

class LineLoginFailed extends LineLoginOutcome {
  const LineLoginFailed(this.message, {this.detail});

  final String message;

  /// 原始錯誤。給工程師看的，不塞進主要訊息裡。
  final String? detail;
}

/// LINE 原生登入。
///
/// 信任模型與 LIFF 相同：拿到 `userId` 即視為該員工本人，後端 `liff_*` RPC
/// 以 `p_line_user_id` 認人。v1.1 會改為把 access token 交給 Edge Function 驗證、
/// 換發可撤銷的 session，屆時這層的介面不變。
class LineLogin {
  const LineLogin();

  static bool _ready = false;

  /// 初始化。重複呼叫無害，但必須在第一次 [login] 之前完成。
  static Future<void> setup() async {
    if (_ready) return;
    await LineSDK.instance.setup(lineChannelId);
    _ready = true;
  }

  Future<LineLoginOutcome> login() async {
    try {
      await setup();
      // openid 不要：v1 只需要 userId，多要一個 scope 會讓授權畫面多一項
      final result = await LineSDK.instance.login(scopes: const ['profile']);
      final profile = result.userProfile;
      if (profile == null) {
        return const LineLoginFailed('LINE 沒有回傳個人資料，請再試一次');
      }
      return LineLoginOk(
        userId: profile.userId,
        displayName: profile.displayName,
      );
    } on PlatformException catch (e) {
      return outcomeFromPlatformError(e);
    } catch (e) {
      return LineLoginFailed('LINE 登入失敗，請再試一次', detail: '$e');
    }
  }

  Future<void> logout() async {
    try {
      await setup();
      await LineSDK.instance.logout();
    } catch (_) {
      // 本機 session 清掉才是重點；撤銷 token 失敗不該擋住登出
    }
  }

  /// iOS 與 Android 的原生 SDK 回的 code 不同，訊息也不同 —— 統一成使用者看得懂的話。
  ///
  /// 公開是為了能單獨測試。這裡最要緊的是「取消」不可被當成錯誤：
  /// 使用者自己退出授權畫面卻看到一塊紅字，會以為系統壞了。
  static LineLoginOutcome outcomeFromPlatformError(PlatformException e) {
    final code = e.code.toUpperCase();
    final raw = '${e.code}: ${e.message ?? ''}';

    if (code.contains('CANCEL')) return const LineLoginCancelled();

    // 授權流程本身起不來：多半是 channel 沒設 bundle id／套件名／簽章指紋
    if (code.contains('AUTHENTICATION_AGENT') || code.contains('AUTHENTICATION')) {
      return LineLoginFailed(
        '無法開啟 LINE 授權畫面。\n'
        '請確認手機已安裝 LINE，並告知管理員檢查 LINE Login 的 App 設定。',
        detail: raw,
      );
    }
    if (code.contains('NETWORK') || code.contains('TIMEOUT')) {
      return LineLoginFailed('網路連線有問題，請確認連線後再試', detail: raw);
    }
    return LineLoginFailed('LINE 登入失敗，請再試一次', detail: raw);
  }
}
