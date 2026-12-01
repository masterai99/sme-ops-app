import 'dart:io';

import 'package:supabase_flutter/supabase_flutter.dart';

/// 打卡模式。對齊 `supabase/functions/clock-in/index.ts` 的 VALID_MODES。
///
/// 舊的 overtime / leave / shift_swap 已於 2026-05-28 移除，不要再加回來。
enum ClockMode {
  normal('normal', '一般'),
  outing('outing', '外出');

  const ClockMode(this.wire, this.label);

  final String wire;
  final String label;
}

enum ClockAction {
  clockIn('clock_in'),
  clockOut('clock_out');

  const ClockAction(this.wire);

  final String wire;
}

/// 打卡結果。
///
/// Edge Function 用「狀態碼 + 結構化欄位」表達各種失敗，不是只回一句錯誤字串。
/// 這裡逐一對應成型別，呼叫端才能針對每種情況給出對的下一步，
/// 而不是把所有失敗都塞進同一個紅色訊息框。
sealed class ClockOutcome {
  const ClockOutcome();
}

/// 成功。[reminder] 是後端補充訊息（外出打卡、代補昨日下班卡等）。
class ClockOk extends ClockOutcome {
  const ClockOk({
    required this.record,
    this.locationName,
    this.method,
    this.reminder,
  });

  final Map<String, dynamic> record;
  final String? locationName;

  /// gps / wifi / gps_weak / bypass / none
  final String? method;
  final String? reminder;

  String? get clockIn => record['clock_in'] as String?;
  String? get clockOut => record['clock_out'] as String?;
}

/// GPS 精度超過後端門檻（200m）。使用者確認後可帶 forceWeakGps 重送，
/// 後端會照打但標記 gps_weak —— 時間照樣記錄，位置僅供參考。
class ClockWeakGps extends ClockOutcome {
  const ClockWeakGps({required this.message, required this.reasons});

  final String message;
  final List<String> reasons;
}

/// 不在任何授權門市範圍內。[reasons] 是後端逐店的判定結果
/// （「某店：GPS 距離 320m / 限 200m」），直接顯示給使用者，不要含糊帶過。
class ClockOutOfRange extends ClockOutcome {
  const ClockOutOfRange({
    required this.message,
    required this.reasons,
    required this.authorizedStores,
  });

  final String message;
  final List<String> reasons;
  final List<String> authorizedStores;
}

/// 後端明確拒絕且重試無用（今日已打過、找不到員工、參數錯誤）。
class ClockRejected extends ClockOutcome {
  const ClockRejected(this.message);

  final String message;
}

/// 連不上後端。可重試，適合進離線佇列。
class ClockOffline extends ClockOutcome {
  const ClockOffline(this.message);

  final String message;
}

/// 打卡的後端存取。
///
/// 走 `clock-in` Edge Function 而非直接寫表：門市比對、跨午夜歸屬、淨工時、
/// 狀態判定全在那支函式裡，與 LIFF 共用同一份邏輯。
///
/// **範圍判定不在這裡做。** 送出經緯度，由後端決定是否在門市範圍內 ——
/// 前端自己算一份只會變成第二個真相來源，兩邊門檻一旦不同步就會出爭議。
class ClockApi {
  const ClockApi({required this.lineUserId, this.employeeName});

  final String lineUserId;
  final String? employeeName;

  Future<ClockOutcome> punch({
    required ClockAction action,
    required ClockMode mode,
    double? lat,
    double? lng,
    double? accuracy,
    bool forceWeakGps = false,
  }) async {
    final body = <String, dynamic>{
      'employee': employeeName,
      'line_user_id': lineUserId,
      'action': action.wire,
      'lat': lat,
      'lng': lng,
      'accuracy': accuracy,
      'clock_mode': mode.wire,
      'force_weak_gps': forceWeakGps,
      // ip 不送：後端優先採信 x-forwarded-for，自報的 IP 本來就不可信
    };

    try {
      final res = await Supabase.instance.client.functions
          .invoke('clock-in', body: body);
      final data = res.data;
      if (data is! Map) {
        return const ClockRejected('後端回應格式不符，請聯絡管理員');
      }
      final record = data['record'];
      if (record is! Map) {
        return ClockRejected('${data['error'] ?? '打卡未完成，請再試一次'}');
      }
      return ClockOk(
        record: Map<String, dynamic>.from(record),
        locationName: data['locationName'] as String?,
        method: data['method'] as String?,
        reminder: data['reminder'] as String?,
      );
    } on FunctionsHttpException catch (e) {
      return outcomeFromError(e.status, e.details);
    } on FunctionsRelayException catch (e) {
      return ClockOffline('連線中繼失敗（${e.status}），請稍後再試');
    } on SocketException {
      return const ClockOffline('目前沒有網路連線');
    } on HttpException {
      return const ClockOffline('連線中斷，請稍後再試');
    } catch (e) {
      // 預期外的狀況不偽裝成功，也不吞掉細節
      return ClockRejected('打卡失敗：$e');
    }
  }

  /// 把 Edge Function 的錯誤回應對應成結果型別。
  ///
  /// 公開是為了能單獨測試 —— 這段決定了使用者每次打卡失敗會看到什麼、
  /// 以及還能不能補救，比送出本身更需要被驗證。
  static ClockOutcome outcomeFromError(int status, dynamic details) {
    final map = details is Map ? details : const {};
    final message = (map['error'] as String?) ?? '打卡失敗（$status）';
    final reasons = (map['reasons'] as List?)?.map((e) => '$e').toList() ??
        const <String>[];

    if (status == 403 && map['gps_weak'] == true) {
      return ClockWeakGps(message: message, reasons: reasons);
    }
    if (status == 403 && map.containsKey('authorized_stores')) {
      return ClockOutOfRange(
        message: message,
        reasons: reasons,
        authorizedStores:
            (map['authorized_stores'] as List?)?.map((e) => '$e').toList() ??
                const [],
      );
    }
    if (status >= 500) {
      return ClockOffline('伺服器暫時無法處理（$status），請稍後再試');
    }
    return ClockRejected(
      reasons.isEmpty ? message : '$message\n${reasons.join('\n')}',
    );
  }
}
