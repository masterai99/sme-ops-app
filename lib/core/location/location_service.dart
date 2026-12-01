import 'dart:async';
import 'dart:math' as math;

import 'package:geolocator/geolocator.dart';

/// 定位結果。失敗時 [error] 有值，呼叫端據此給出具體訊息，不做靜默失敗。
class LocationFix {
  const LocationFix({this.lat, this.lng, this.accuracy, this.error});

  final double? lat;
  final double? lng;
  final double? accuracy;
  final LocationError? error;

  bool get ok => lat != null && lng != null;

  /// 精度超過 100 公尺視為不可靠 —— 與 LIFF 端一致，後端會標記 gps_weak。
  bool get weak => accuracy == null || accuracy! > 100;
}

enum LocationError {
  serviceDisabled,
  permissionDenied,
  permissionDeniedForever,
  timeout,
  unknown;

  String get message => switch (this) {
        serviceDisabled => '手機的定位功能沒有開啟，請到設定中開啟',
        permissionDenied => '需要定位權限才能打卡，請允許存取位置',
        permissionDeniedForever => '定位權限已被永久拒絕，請到系統設定中開啟',
        timeout => '定位時間過長，請移動到收訊較好的地方再試',
        unknown => '無法取得位置，請稍後再試',
      };
}

/// 原生定位。
///
/// 只申請「使用 App 期間」權限 —— 打卡不需要背景定位，且背景定位跨 Android
/// 廠商的到達率不足以作為考勤依據（見 PLAN.md）。
///
/// LIFF 端因 webview 的 geolocation callback 可能不回，必須自寫看門狗；
/// 原生 API 的 timeLimit 可靠，不需要那層補丁。
class LocationService {
  const LocationService();

  static const _timeout = Duration(seconds: 12);

  Future<LocationFix> current() async {
    try {
      if (!await Geolocator.isLocationServiceEnabled()) {
        return const LocationFix(error: LocationError.serviceDisabled);
      }

      var perm = await Geolocator.checkPermission();
      if (perm == LocationPermission.denied) {
        perm = await Geolocator.requestPermission();
      }
      if (perm == LocationPermission.deniedForever) {
        return const LocationFix(error: LocationError.permissionDeniedForever);
      }
      if (perm == LocationPermission.denied) {
        return const LocationFix(error: LocationError.permissionDenied);
      }

      final p = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.high,
          timeLimit: _timeout,
        ),
      );
      return LocationFix(
        lat: p.latitude,
        lng: p.longitude,
        accuracy: p.accuracy,
      );
    } on TimeoutException {
      return const LocationFix(error: LocationError.timeout);
    } catch (_) {
      return const LocationFix(error: LocationError.unknown);
    }
  }

  /// 兩點距離（公尺）。用於門市半徑判定。
  static double distanceMeters(
      double lat1, double lng1, double lat2, double lng2) {
    const earthRadius = 6371000.0;
    final dLat = _rad(lat2 - lat1);
    final dLng = _rad(lng2 - lng1);
    final a = math.sin(dLat / 2) * math.sin(dLat / 2) +
        math.cos(_rad(lat1)) *
            math.cos(_rad(lat2)) *
            math.sin(dLng / 2) *
            math.sin(dLng / 2);
    return earthRadius * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a));
  }

  static double _rad(double deg) => deg * math.pi / 180.0;
}
