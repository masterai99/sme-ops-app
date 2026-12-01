import 'package:flutter_test/flutter_test.dart';
import 'package:sme_ops_mobile/core/data/api.dart';
import 'package:sme_ops_mobile/core/data/clock_api.dart';

/// 這裡的輸入全部照 `supabase/functions/clock-in/index.ts` 實際回的格式寫。
/// 後端若改了回應結構，這些測試要先紅，而不是等到員工打不了卡才發現。
void main() {
  group('打卡失敗的對應', () {
    test('GPS 精度不足 → 可由使用者確認後補送', () {
      final o = ClockApi.outcomeFromError(403, {
        'error': '打卡失敗：GPS 精確度不足',
        'reasons': ['GPS 精確度 320m（限 200m）'],
        'gps_weak': true,
        'ip': '1.2.3.4',
      });

      expect(o, isA<ClockWeakGps>());
      final w = o as ClockWeakGps;
      expect(w.message, contains('GPS'));
      expect(w.reasons, hasLength(1));
    });

    test('不在範圍內 → 帶出逐店理由與授權門市', () {
      final o = ClockApi.outcomeFromError(403, {
        'error': '打卡失敗：你不在任何授權門市的範圍內',
        'reasons': [
          '中山店：GPS 距離 820m / 限 200m',
          '信義店：IP 1.2.3.4 不在 WiFi 白名單',
        ],
        'authorized_stores': ['中山店', '信義店'],
        'ip': '1.2.3.4',
      });

      expect(o, isA<ClockOutOfRange>());
      final r = o as ClockOutOfRange;
      expect(r.reasons, hasLength(2));
      expect(r.authorizedStores, ['中山店', '信義店']);
    });

    test('兩種 403 不可混淆 —— gps_weak 優先於範圍判定', () {
      // 後端在 gps_weak 的回應裡不帶 authorized_stores，但即使之後帶了，
      // 也必須走「可確認後補送」那條路，不能變成死路一條的超出範圍。
      final o = ClockApi.outcomeFromError(403, {
        'error': '打卡失敗：GPS 精確度不足',
        'reasons': ['GPS 精確度 320m（限 200m）'],
        'gps_weak': true,
        'authorized_stores': ['中山店'],
      });
      expect(o, isA<ClockWeakGps>());
    });

    test('今日已打過 → 明確拒絕，重試無用', () {
      final o = ClockApi.outcomeFromError(409, {'error': '今日已打過上班卡'});
      expect(o, isA<ClockRejected>());
      expect((o as ClockRejected).message, '今日已打過上班卡');
    });

    test('找不到員工 → 明確拒絕', () {
      final o = ClockApi.outcomeFromError(404, {'error': '找不到員工資料'});
      expect(o, isA<ClockRejected>());
    });

    test('伺服器錯誤 → 視為可重試，不要叫使用者去找管理員', () {
      final o = ClockApi.outcomeFromError(500, {'error': '伺服器錯誤'});
      expect(o, isA<ClockOffline>());
    });

    test('沒有 reasons 時訊息不應出現空行', () {
      final o = ClockApi.outcomeFromError(400, {'error': '缺少必要參數 (action)'});
      expect((o as ClockRejected).message, '缺少必要參數 (action)');
    });

    test('回應不是物件也不能炸', () {
      final o = ClockApi.outcomeFromError(502, 'Bad Gateway');
      expect(o, isA<ClockOffline>());
    });
  });

  group('打卡模式', () {
    test('只有後端 VALID_MODES 的兩種', () {
      expect(ClockMode.values.map((e) => e.wire), ['normal', 'outing']);
    });

    test('action 字串與後端一致', () {
      expect(ClockAction.clockIn.wire, 'clock_in');
      expect(ClockAction.clockOut.wire, 'clock_out');
    });
  });

  group('出勤工作日（6 點換天）', () {
    // 傳入的是 UTC；函式內部 +8 小時換成台灣時間再判斷。
    String wd(String utcIso) => Api.workDay(DateTime.parse(utcIso));

    test('白天 → 當天', () {
      // 台灣 2026-12-01 14:00
      expect(wd('2026-12-01T06:00:00Z'), '2026-12-01');
    });

    test('剛過午夜 → 算前一天（夜班跨午夜）', () {
      // 台灣 2026-12-02 01:00
      expect(wd('2026-12-01T17:00:00Z'), '2026-12-01');
    });

    test('清晨 5:59 → 仍算前一天', () {
      // 台灣 2026-12-02 05:59
      expect(wd('2026-12-01T21:59:00Z'), '2026-12-01');
    });

    test('6:00 整 → 換成新的一天', () {
      // 台灣 2026-12-02 06:00
      expect(wd('2026-12-01T22:00:00Z'), '2026-12-02');
    });

    test('跨月與跨年也要對', () {
      // 台灣 2027-01-01 03:00 → 應歸 2026-12-31
      expect(wd('2026-12-31T19:00:00Z'), '2026-12-31');
      // 台灣 2026-03-01 02:00 → 應歸 2026-02-28
      expect(wd('2026-02-28T18:00:00Z'), '2026-02-28');
    });

    test('月份與日期要補零', () {
      // 台灣 2026-01-05 10:00
      expect(wd('2026-01-05T02:00:00Z'), '2026-01-05');
    });
  });
}
