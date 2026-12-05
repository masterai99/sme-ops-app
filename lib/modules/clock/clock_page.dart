import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/auth/auth_provider.dart';
import '../../core/data/api.dart';
import '../../core/data/clock_api.dart';
import '../../core/location/location_service.dart';
import '../../core/theme/app_theme.dart';
import '../../app/shell_page.dart';
import '../../core/theme/kit.dart';

final _todayProvider =
    FutureProvider.autoDispose<Map<String, dynamic>?>((ref) async {
  final api = ref.watch(apiProvider);
  return api == null ? null : api.todayAttendance();
});

final _scheduleProvider =
    FutureProvider.autoDispose<List<Map<String, dynamic>>>((ref) async {
  final api = ref.watch(apiProvider);
  if (api == null) return const [];
  final now = DateTime.now();
  return api
      .myScheduleMonth('${now.year}-${now.month.toString().padLeft(2, '0')}');
});

/// 可打卡的門市（含座標與允許半徑）。
final _storesProvider = FutureProvider.autoDispose<List<dynamic>>((ref) async {
  final api = ref.watch(apiProvider);
  final me = ref.watch(meProvider).value;
  final id = (me?['id'] as num?)?.toInt();
  if (api == null || id == null) return const [];
  return api.clockStores(id);
});

/// 目前定位。
final _fixProvider = FutureProvider.autoDispose<LocationFix>((ref) async {
  return ref.watch(locationServiceProvider).current();
});

/// 最近的門市與距離。
class _Nearest {
  const _Nearest({this.name, this.distance, this.radius});

  final String? name;
  final int? distance;
  final int? radius;

  bool get inRange =>
      distance != null && radius != null && distance! <= radius!;
}

/// **這個不是用來擋人的** —— 範圍判定在後端（它會輪巡所有授權門市、
/// GPS 不過改試門市網路 IP）。這裡算距離純粹是讓人在按下去之前就知道
/// 自己站在哪、差多遠，不要按了才被退。
final _nearestProvider = Provider.autoDispose<_Nearest>((ref) {
  final fix = ref.watch(_fixProvider).value;
  final stores = ref.watch(_storesProvider).value ?? const [];
  if (fix == null || !fix.ok || stores.isEmpty) return const _Nearest();

  _Nearest? best;
  for (final s in stores) {
    if (s is! Map) continue;
    final lat = (s['lat'] as num?)?.toDouble();
    final lng = (s['lng'] as num?)?.toDouble();
    if (lat == null || lng == null) continue;
    final d =
        LocationService.distanceMeters(fix.lat!, fix.lng!, lat, lng).round();
    if (best == null || d < best.distance!) {
      best = _Nearest(
        name: '${s['name'] ?? ''}',
        distance: d,
        radius: (s['clock_radius'] as num?)?.toInt() ?? 150,
      );
    }
  }
  return best ?? const _Nearest();
});

/// 打卡頁。
///
/// 整頁只有一個主動作。其餘資訊（在哪家店、差多遠、班表、模式）
/// 都是為了讓人在按下去之前就有把握，不是裝飾。
class ClockPage extends ConsumerStatefulWidget {
  const ClockPage({super.key});

  @override
  ConsumerState<ClockPage> createState() => _ClockPageState();
}

class _ClockPageState extends ConsumerState<ClockPage> {
  /// 送出中的閘門。不交給 setState —— 要在第一個 await 之前就擋掉連點，
  /// 等畫面重建才生效的旗標會漏掉第二次點擊，變成打兩次卡。
  bool _busy = false;

  ClockMode _mode = ClockMode.normal;

  @override
  Widget build(BuildContext context) {
    final d = ref.watch(_todayProvider).value;
    final sched = ref.watch(_scheduleProvider).value ?? const [];
    final inAt = _hhmm(d?['clock_in'] as String?);
    final outAt = _hhmm(d?['clock_out'] as String?);
    final shift = _shift(sched, Api.workDay());

    final phase = inAt == null
        ? _Phase.clockIn
        : (outAt == null ? _Phase.clockOut : _Phase.done);

    return RefreshIndicator(
      onRefresh: () async {
        ref.invalidate(_todayProvider);
        ref.invalidate(_fixProvider);
        ref.invalidate(_storesProvider);
      },
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.only(bottom: kNavSpace),
        children: [
          SafeArea(
            bottom: false,
            child: PageHeader(
              eyebrow: _todayLabel(),
              title: '打卡',
              trailing: HeadPill(
                switch (phase) {
                  _Phase.clockIn => '尚未上班',
                  _Phase.clockOut => '上班中',
                  _Phase.done => '今日完成',
                },
                dotColor: switch (phase) {
                  _Phase.clockIn => AppColors.warning,
                  _Phase.clockOut => AppColors.accent,
                  _Phase.done => AppColors.textMuted,
                },
              ),
            ),
          ),
          const SizedBox(height: 16),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 18),
            child: Column(children: [
              SoftCard(
                colors: AppColors.greenCard,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Eyebrow('今日紀錄',
                        detail: shift == null ? null : '班表 $shift',
                        color: AppColors.accent),
                    const SizedBox(height: 16),
                    Row(children: [
                      Expanded(child: _Stamp(label: '上班', time: inAt)),
                      Container(
                          width: 1,
                          height: 44,
                          color: Colors.white.withValues(alpha: .85)),
                      Expanded(child: _Stamp(label: '下班', time: outAt)),
                    ]),
                    if (d?['status'] != null) ...[
                      const SizedBox(height: 12),
                      InfoRow('狀態', '${d!['status']}',
                          dot: d['status'] == '正常'
                              ? AppColors.accent
                              : AppColors.warning),
                    ],
                  ],
                ),
              ),
              const _LocationCard(),
              _ModeCard(
                mode: _mode,
                onChanged: _busy ? null : (m) => setState(() => _mode = m),
              ),
              const SizedBox(height: 4),
              if (phase != _Phase.done)
                _BigAction(
                  phase: phase,
                  busy: _busy,
                  onTap: () => _punch(phase == _Phase.clockIn
                      ? ClockAction.clockIn
                      : ClockAction.clockOut),
                )
              else
                const EmptyState(
                  icon: Icons.check_circle_outline_rounded,
                  title: '今天的卡都打完了',
                  hint: '辛苦了',
                ),
              if (phase == _Phase.clockOut) ...[
                const SizedBox(height: 12),
                const Text('下班打卡後無法再修改，確認真的要下班了再按',
                    textAlign: TextAlign.center,
                    style:
                        TextStyle(fontSize: 12.5, color: AppColors.textMuted)),
              ],
            ]),
          ),
        ],
      ),
    );
  }

  // ───────────────────────────────────────────────────────────
  Future<void> _punch(ClockAction action) async {
    if (_busy) return;
    _busy = true;
    setState(() {});

    try {
      final api = ref.read(clockApiProvider);
      if (api == null) {
        await _alert('尚未登入', '請先用 LINE 登入後再打卡。');
        return;
      }

      // 外出模式後端免驗位置 —— 不必為了一個不會被用到的值讓人多等十幾秒
      LocationFix? fix;
      if (_mode == ClockMode.normal) {
        fix = await ref.read(locationServiceProvider).current();
        if (!fix.ok) {
          final go = await _confirm(
            title: '無法取得位置',
            body: '${fix.error?.message ?? '無法取得位置'}\n\n'
                '仍可送出：若你在門市網路下，系統會改用網路位置判定。\n'
                '打卡時間一樣會被記錄。',
            confirmLabel: '仍要打卡',
            color: AppColors.orange,
          );
          if (!go) return;
        }
      }

      var outcome = await api.punch(
        action: action,
        mode: _mode,
        lat: fix?.lat,
        lng: fix?.lng,
        accuracy: fix?.accuracy,
      );

      if (outcome is ClockWeakGps) {
        final go = await _confirm(
          title: 'GPS 定位不穩定',
          body: [
            outcome.message,
            ...outcome.reasons,
            '',
            '仍要打卡的話，位置僅供參考，打卡時間會照樣記錄。'
          ].join('\n'),
          confirmLabel: '仍要打卡',
          color: AppColors.orange,
        );
        if (!go) return;
        outcome = await api.punch(
          action: action,
          mode: _mode,
          lat: fix?.lat,
          lng: fix?.lng,
          accuracy: fix?.accuracy,
          forceWeakGps: true,
        );
      }

      await _handle(action, outcome);
    } finally {
      _busy = false;
      if (mounted) setState(() {});
    }
  }

  Future<void> _handle(ClockAction action, ClockOutcome outcome) async {
    final verb = action == ClockAction.clockIn ? '上班' : '下班';

    switch (outcome) {
      case ClockOk():
        // 戶外、吵雜、不看螢幕也知道成功了 —— 這是 LIFF 給不了的
        await HapticFeedback.heavyImpact();
        ref.invalidate(_todayProvider);
        final where = outcome.locationName;
        _toast(
            '$verb打卡成功${where == null || where == '未知' ? '' : ' · $where'}',
            AppColors.green,
            Icons.check_circle_rounded);
        if (outcome.reminder != null) await _alert('提醒', outcome.reminder!);

      case ClockWeakGps():
        await _alert('打卡未完成', outcome.message);

      case ClockOutOfRange():
        await _outOfRange(action, outcome);

      case ClockRejected():
        ref.invalidate(_todayProvider);
        await _alert('打卡未完成', outcome.message);

      case ClockOffline():
        _toast(outcome.message, AppColors.red, Icons.wifi_off_rounded,
            action: SnackBarAction(
                label: '重試',
                textColor: Colors.white,
                onPressed: () => _punch(action)));
    }
  }

  Future<void> _outOfRange(ClockAction action, ClockOutOfRange o) async {
    if (!mounted) return;
    final useOuting = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        icon: const Icon(Icons.wrong_location_rounded,
            size: 34, color: AppColors.red),
        title: const Text('不在門市範圍內'),
        content: SingleChildScrollView(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(o.message,
                  style: const TextStyle(
                      fontSize: 15, color: AppColors.textSecondary)),
              if (o.reasons.isNotEmpty) ...[
                const SizedBox(height: 12),
                for (final r in o.reasons)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 4),
                    child: Text('· $r',
                        style: const TextStyle(
                            fontSize: 14, color: AppColors.text)),
                  ),
              ],
              if (o.authorizedStores.isNotEmpty) ...[
                const SizedBox(height: 10),
                Text('你被授權的門市：${o.authorizedStores.join('、')}',
                    style: const TextStyle(
                        fontSize: 13, color: AppColors.textMuted)),
              ],
            ],
          ),
        ),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: const Text('知道了')),
          FilledButton.icon(
            onPressed: () => Navigator.pop(ctx, true),
            icon: const Icon(Icons.flight_takeoff_rounded, size: 19),
            label: const Text('改用外出打卡'),
          ),
        ],
      ),
    );
    if (useOuting == true && mounted) {
      setState(() => _mode = ClockMode.outing);
      await _punch(action);
    }
  }

  Future<bool> _confirm({
    required String title,
    required String body,
    required String confirmLabel,
    required Color color,
  }) async {
    if (!mounted) return false;
    final r = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(title),
        content: SingleChildScrollView(
          child: Text(body,
              style: const TextStyle(
                  fontSize: 15, height: 1.6, color: AppColors.textSecondary)),
        ),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: const Text('取消')),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: color),
            onPressed: () => Navigator.pop(ctx, true),
            child: Text(confirmLabel),
          ),
        ],
      ),
    );
    return r ?? false;
  }

  Future<void> _alert(String title, String body) async {
    if (!mounted) return;
    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(title),
        content: SingleChildScrollView(
          child: Text(body,
              style: const TextStyle(
                  fontSize: 15, height: 1.6, color: AppColors.textSecondary)),
        ),
        actions: [
          FilledButton(
              onPressed: () => Navigator.pop(ctx), child: const Text('知道了')),
        ],
      ),
    );
  }

  void _toast(String text, Color color, IconData icon,
      {SnackBarAction? action}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(
        backgroundColor: color,
        duration: const Duration(seconds: 4),
        action: action,
        content: Row(children: [
          Icon(icon, color: Colors.white, size: 21),
          const SizedBox(width: 8),
          Expanded(
              child: Text(text,
                  style: const TextStyle(fontSize: 15, color: Colors.white))),
        ]),
      ));
  }

  // ───────────────────────────────────────────────────────────
  static String _todayLabel() {
    final n = DateTime.now();
    const week = ['一', '二', '三', '四', '五', '六', '日'];
    return '${n.month}/${n.day}（${week[n.weekday - 1]}）';
  }

  static String? _shift(List<Map<String, dynamic>> rows, String date) {
    String t(dynamic v) {
      final x = '$v';
      return x.length >= 5 ? x.substring(0, 5) : x;
    }

    for (final r in rows) {
      if ('${r['sched_date']}'.startsWith(date)) {
        final s = r['start_time'], e = r['end_time'];
        if (s == null || e == null) return null;
        return '${t(s)} – ${t(e)}';
      }
    }
    return null;
  }

  static String? _hhmm(String? raw) {
    if (raw == null || raw.isEmpty) return null;
    if (RegExp(r'^\d{1,2}:\d{2}').hasMatch(raw)) {
      final p = raw.split(':');
      return '${p[0].padLeft(2, '0')}:${p[1].substring(0, 2)}';
    }
    final t = DateTime.tryParse(raw)?.toLocal();
    if (t == null) return raw;
    return '${t.hour.toString().padLeft(2, '0')}:'
        '${t.minute.toString().padLeft(2, '0')}';
  }
}

enum _Phase { clockIn, clockOut, done }

// ─────────────────────────────────────────────────────────────
/// 位置卡。在哪家店、差多遠、GPS 準不準 —— 按下去之前就要知道。
class _LocationCard extends ConsumerWidget {
  const _LocationCard();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final fixAsync = ref.watch(_fixProvider);
    final near = ref.watch(_nearestProvider);
    final fix = fixAsync.value;

    final (chipText, chipColor) = fixAsync.isLoading
        ? ('定位中…', AppColors.textSecondary)
        : (fix == null || !fix.ok)
            ? ('定位失敗', AppColors.red)
            : near.name == null
                ? ('無法比對門市', AppColors.orange)
                : near.inRange
                    ? ('在範圍內', AppColors.green)
                    : ('超出範圍', AppColors.red);

    return SoftCard(
      colors: AppColors.plainCard,
      framed: false,
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Expanded(
              child: Eyebrow('目前位置', color: AppColors.textSecondary)),
          StatusChip(chipText, color: chipColor),
        ]),
        const SizedBox(height: 10),
        if (fixAsync.isLoading)
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 10),
            child: SizedBox(
                height: 18,
                width: 18,
                child: CircularProgressIndicator(strokeWidth: 2)),
          )
        else if (fix == null || !fix.ok)
          Column(children: [
            Text(fix?.error?.message ?? '無法取得位置',
                style: const TextStyle(
                    fontSize: 13.5, height: 1.5, color: AppColors.textMuted)),
            const SizedBox(height: 10),
            PillButton('重新定位',
                primary: false,
                arrow: false,
                onPressed: () => ref.invalidate(_fixProvider)),
          ])
        else ...[
          if (near.name != null) ...[
            InfoRow('最近門市', near.name!),
            InfoRow(
              '距離',
              '${near.distance} 公尺（允許 ${near.radius}m）',
              valueColor: near.inRange ? AppColors.green : AppColors.red,
            ),
          ] else
            const InfoRow('最近門市', '門市未設定座標',
                valueColor: AppColors.textMuted),
          InfoRow(
            'GPS 精度',
            '${fix.accuracy?.round() ?? '—'} 公尺',
            valueColor: fix.weak ? AppColors.orange : null,
          ),
          if (fix.weak)
            Container(
              width: double.infinity,
              margin: const EdgeInsets.only(top: 10),
              padding: const EdgeInsets.fromLTRB(12, 9, 12, 9),
              decoration: BoxDecoration(
                color: AppColors.warningDim,
                borderRadius: BorderRadius.circular(12),
              ),
              child: const Text('GPS 訊號較弱，定位僅供參考。仍可打卡，時間照樣記錄。',
                  style: TextStyle(
                      fontSize: 12.5,
                      height: 1.6,
                      color: AppColors.warning)),
            ),
        ],
      ]),
    );
  }
}

// ─────────────────────────────────────────────────────────────
class _ModeCard extends StatelessWidget {
  const _ModeCard({required this.mode, required this.onChanged});

  final ClockMode mode;
  final ValueChanged<ClockMode>? onChanged;

  @override
  Widget build(BuildContext context) {
    return SoftCard(
      colors: AppColors.plainCard,
      framed: false,
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        const Eyebrow('打卡模式'),
        const SizedBox(height: 12),
        Row(children: [
          Expanded(
              child: _ModeChip(
                  label: '一般',
                  icon: Icons.store_rounded,
                  selected: mode == ClockMode.normal,
                  onTap: onChanged == null
                      ? null
                      : () => onChanged!(ClockMode.normal))),
          const SizedBox(width: 8),
          Expanded(
              child: _ModeChip(
                  label: '外出',
                  icon: Icons.flight_takeoff_rounded,
                  selected: mode == ClockMode.outing,
                  onTap: onChanged == null
                      ? null
                      : () => onChanged!(ClockMode.outing))),
        ]),
        const SizedBox(height: 10),
        Text(
          mode == ClockMode.normal
              ? '須在門市 GPS 範圍或門市網路內'
              : '免位置驗證，紀錄會標記為「外出」',
          style: const TextStyle(fontSize: 12.5, color: AppColors.textMuted),
        ),
      ]),
    );
  }
}

class _ModeChip extends StatelessWidget {
  const _ModeChip({
    required this.label,
    required this.icon,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final IconData icon;
  final bool selected;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final c = selected ? AppColors.accent : AppColors.textMuted;
    return Material(
      color: selected ? AppColors.accentDim : AppColors.surface,
      borderRadius: BorderRadius.circular(999),
      child: InkWell(
        borderRadius: BorderRadius.circular(999),
        onTap: onTap,
        child: Container(
          height: 46,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(999),
            border: Border.all(
                color: selected ? AppColors.accent : AppColors.border,
                width: selected ? 1.5 : 1),
          ),
          child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
            Icon(icon, size: 18, color: c),
            const SizedBox(width: 7),
            Text(label,
                style: TextStyle(
                    fontSize: 15, fontWeight: FontWeight.w800, color: c)),
          ]),
        ),
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────
/// 主動作。刻意做大 —— 戶外、趕時間、手濕都按得到。
class _BigAction extends StatelessWidget {
  const _BigAction({
    required this.phase,
    required this.busy,
    required this.onTap,
  });

  final _Phase phase;
  final bool busy;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final (label, icon, color) = switch (phase) {
      _Phase.clockIn => ('上班打卡', Icons.login_rounded, AppColors.accent),
      _Phase.clockOut => ('下班打卡', Icons.logout_rounded, AppColors.text),
      _Phase.done =>
        ('今日已完成', Icons.check_rounded, AppColors.textSecondary),
    };

    return Opacity(
      opacity: busy ? .6 : 1,
      child: DecoratedBox(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(28),
          boxShadow: busy
              ? null
              : [
                  BoxShadow(
                      color: color.withValues(alpha: .32),
                      blurRadius: 20,
                      offset: const Offset(0, 8)),
                ],
        ),
        child: Material(
          color: color,
          borderRadius: BorderRadius.circular(28),
          child: InkWell(
            borderRadius: BorderRadius.circular(28),
            onTap: busy ? null : onTap,
            child: SizedBox(
              height: 112,
              width: double.infinity,
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: busy
                    ? const [
                        SizedBox(
                            width: 30,
                            height: 30,
                            child: CircularProgressIndicator(
                                color: Colors.white, strokeWidth: 3)),
                        SizedBox(height: 10),
                        Text('送出中…',
                            style: TextStyle(
                                fontSize: 17,
                                fontWeight: FontWeight.w800,
                                color: Colors.white)),
                      ]
                    : [
                        Icon(icon, size: 34, color: Colors.white),
                        const SizedBox(height: 7),
                        Text(label,
                            style: const TextStyle(
                                fontSize: 21,
                                fontWeight: FontWeight.w800,
                                letterSpacing: 1,
                                color: Colors.white)),
                      ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// 上下班時間。
class _Stamp extends StatelessWidget {
  const _Stamp({required this.label, required this.time});

  final String label;
  final String? time;

  @override
  Widget build(BuildContext context) {
    final has = time != null;
    return Column(children: [
      Text(label,
          style: const TextStyle(
              fontSize: 12.5,
              fontWeight: FontWeight.w700,
              color: AppColors.textMuted)),
      const SizedBox(height: 5),
      Text(time ?? '—',
          style: TextStyle(
              fontSize: 29,
              fontWeight: FontWeight.w700,
              height: 1.1,
              letterSpacing: -.8,
              color: has ? AppColors.text : AppColors.textMuted)),
    ]);
  }
}
