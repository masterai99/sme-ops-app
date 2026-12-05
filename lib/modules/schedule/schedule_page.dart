import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../app/shell_page.dart';
import '../../core/auth/auth_provider.dart';
import '../../core/theme/app_theme.dart';
import '../../core/theme/kit.dart';

/// 某個月的班表。key 是 `YYYY-MM`。
final _monthProvider = FutureProvider.autoDispose
    .family<List<Map<String, dynamic>>, String>((ref, ym) async {
  final api = ref.watch(apiProvider);
  if (api == null) return const [];
  return api.myScheduleMonth(ym);
});

/// 我的班表。
///
/// 月曆而不是清單：排班要看的是形狀 —— 連上幾天、休在哪裡。
/// 拉成一條清單，就得自己在腦袋裡排回月曆。
///
/// 資料來自 `liff_get_my_schedule_month`，一次一個月，往前後翻各自快取。
class SchedulePage extends ConsumerStatefulWidget {
  const SchedulePage({super.key});

  @override
  ConsumerState<SchedulePage> createState() => _SchedulePageState();
}

class _SchedulePageState extends ConsumerState<SchedulePage> {
  late DateTime _month = _firstOfThisMonth();

  static DateTime _firstOfThisMonth() {
    final n = DateTime.now();
    return DateTime(n.year, n.month);
  }

  String get _ym => '${_month.year}-${_month.month.toString().padLeft(2, '0')}';

  void _shift(int months) =>
      setState(() => _month = DateTime(_month.year, _month.month + months));

  @override
  Widget build(BuildContext context) {
    final rows = ref.watch(_monthProvider(_ym));

    return ListView(
      padding: const EdgeInsets.only(bottom: kNavSpace),
      children: [
        const SafeArea(
          bottom: false,
          child: PageHeader(eyebrow: '已發布的排班', title: '我的班表'),
        ),
        const SizedBox(height: 4),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 18),
          child: Column(children: [
            _MonthBar(
              label: '${_month.year} 年 ${_month.month} 月',
              onPrev: () => _shift(-1),
              onNext: () => _shift(1),
            ),
            const SizedBox(height: 14),
            rows.when(
              loading: () => const Padding(
                  padding: EdgeInsets.symmetric(vertical: 60),
                  child: Loading()),
              error: (e, _) => EmptyState(
                  icon: Icons.cloud_off_rounded,
                  title: '班表讀取失敗',
                  hint: '$e'),
              data: (list) {
                final byDay = _index(list);
                return Column(children: [
                  _Calendar(month: _month, byDay: byDay),
                  const SizedBox(height: 18),
                  if (byDay.isEmpty)
                    const EmptyState(
                        icon: Icons.event_busy_rounded,
                        title: '這個月還沒有班表',
                        hint: '排班發布後才看得到')
                  else
                    _Summary(month: _month, byDay: byDay),
                ]);
              },
            ),
          ]),
        ),
      ],
    );
  }

  /// 日 → 班別字串。沒有起訖時間的列代表「休」，不放進表裡。
  static Map<int, String> _index(List<Map<String, dynamic>> rows) {
    final out = <int, String>{};
    for (final r in rows) {
      final d = DateTime.tryParse('${r['sched_date']}');
      final s = _hhmm(r['start_time']);
      final e = _hhmm(r['end_time']);
      if (d == null || s == null || e == null) continue;
      out[d.day] = '$s – $e';
    }
    return out;
  }

  static String? _hhmm(dynamic v) {
    final s = '${v ?? ''}';
    if (s.isEmpty || s == 'null') return null;
    return s.length >= 5 ? s.substring(0, 5) : s;
  }
}

// ─────────────────────────────────────────────────────────────

class _MonthBar extends StatelessWidget {
  const _MonthBar({
    required this.label,
    required this.onPrev,
    required this.onNext,
  });

  final String label;
  final VoidCallback onPrev;
  final VoidCallback onNext;

  @override
  Widget build(BuildContext context) {
    return Row(children: [
      _Arrow(icon: Icons.chevron_left_rounded, onTap: onPrev),
      Expanded(
        child: Text(label,
            textAlign: TextAlign.center,
            style: const TextStyle(
                fontSize: 17,
                fontWeight: FontWeight.w700,
                color: AppColors.text)),
      ),
      _Arrow(icon: Icons.chevron_right_rounded, onTap: onNext),
    ]);
  }
}

class _Arrow extends StatelessWidget {
  const _Arrow({required this.icon, required this.onTap});

  final IconData icon;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.surface,
      shape: const CircleBorder(side: BorderSide(color: AppColors.border)),
      child: InkWell(
        customBorder: const CircleBorder(),
        onTap: onTap,
        child: SizedBox(
            width: 40,
            height: 40,
            child: Icon(icon, size: 22, color: AppColors.text)),
      ),
    );
  }
}

class _Calendar extends StatelessWidget {
  const _Calendar({required this.month, required this.byDay});

  final DateTime month;
  final Map<int, String> byDay;

  @override
  Widget build(BuildContext context) {
    const week = ['一', '二', '三', '四', '五', '六', '日'];
    final days = DateUtils.getDaysInMonth(month.year, month.month);
    // DateTime.weekday：週一=1…週日=7，正好對上以週一起始的排列
    final lead = DateTime(month.year, month.month, 1).weekday - 1;
    final today = DateTime.now();
    final isThisMonth = today.year == month.year && today.month == month.month;

    return SoftCard(
      colors: AppColors.plainCard,
      framed: false,
      padding: const EdgeInsets.fromLTRB(12, 14, 12, 14),
      child: Column(children: [
        Row(children: [
          for (var i = 0; i < 7; i++)
            Expanded(
              child: Text(week[i],
                  textAlign: TextAlign.center,
                  style: TextStyle(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w700,
                      color: i >= 5
                          ? AppColors.textMuted
                          : AppColors.textSecondary)),
            ),
        ]),
        const SizedBox(height: 8),
        GridView.count(
          crossAxisCount: 7,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          childAspectRatio: .78,
          children: [
            for (var i = 0; i < lead; i++) const SizedBox.shrink(),
            for (var d = 1; d <= days; d++)
              _Day(
                day: d,
                shift: byDay[d],
                isToday: isThisMonth && today.day == d,
                isWeekend:
                    DateTime(month.year, month.month, d).weekday >= 6,
              ),
          ],
        ),
      ]),
    );
  }
}

class _Day extends StatelessWidget {
  const _Day({
    required this.day,
    required this.shift,
    required this.isToday,
    required this.isWeekend,
  });

  final int day;
  final String? shift;
  final bool isToday;
  final bool isWeekend;

  @override
  Widget build(BuildContext context) {
    final on = shift != null;
    return Padding(
      padding: const EdgeInsets.all(2),
      child: Container(
        decoration: BoxDecoration(
          color: on ? AppColors.accentDim : Colors.transparent,
          borderRadius: BorderRadius.circular(11),
          border:
              isToday ? Border.all(color: AppColors.text, width: 1.4) : null,
        ),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text('$day',
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: on ? FontWeight.w700 : FontWeight.w500,
                  color: on
                      ? AppColors.accent
                      : (isWeekend
                          ? AppColors.textMuted
                          : AppColors.textSecondary),
                )),
            const SizedBox(height: 2),
            // 格子只放開始時間，完整起訖在下面那張表
            Text(on ? shift!.split(' – ').first : '休',
                style: TextStyle(
                  fontSize: 9.5,
                  height: 1.1,
                  fontWeight: FontWeight.w600,
                  color: on ? AppColors.accent : AppColors.textMuted,
                )),
          ],
        ),
      ),
    );
  }
}

/// 這個月上幾天、總時數，以及接下來幾天的班。
class _Summary extends StatelessWidget {
  const _Summary({required this.month, required this.byDay});

  final DateTime month;
  final Map<int, String> byDay;

  @override
  Widget build(BuildContext context) {
    final hours = byDay.values.fold<double>(0, (a, s) => a + _span(s));
    final today = DateTime.now();
    final isThisMonth = today.year == month.year && today.month == month.month;

    // 本月看「接下來」，其他月看整個月
    final upcoming =
        byDay.keys.where((d) => !isThisMonth || d >= today.day).toList()
          ..sort();

    return Column(children: [
      Row(children: [
        Expanded(
            child: _Stat(label: '上班天數', value: '${byDay.length}', unit: '天')),
        const SizedBox(width: 13),
        Expanded(child: _Stat(label: '排定時數', value: _trim(hours), unit: '小時')),
      ]),
      if (upcoming.isNotEmpty) ...[
        const SizedBox(height: 18),
        SectionLabel(isThisMonth ? '接下來' : '全部班別'),
        SoftCard(
          colors: AppColors.plainCard,
          framed: false,
          padding: const EdgeInsets.fromLTRB(18, 6, 18, 10),
          child: Column(children: [
            for (final d in upcoming.take(isThisMonth ? 8 : 31))
              InfoRow(
                '${month.month}/$d（${_weekday(DateTime(month.year, month.month, d).weekday)}）',
                byDay[d]!,
              ),
          ]),
        ),
      ],
    ]);
  }

  /// 班別時數。跨午夜（下班時間比上班早）要加一天，否則會算成負的。
  static double _span(String s) {
    final p = s.split(' – ');
    if (p.length != 2) return 0;
    final a = _min(p[0]);
    final b = _min(p[1]);
    if (a == null || b == null) return 0;
    final diff = b >= a ? b - a : b + 1440 - a;
    return diff / 60.0;
  }

  static int? _min(String hhmm) {
    final p = hhmm.split(':');
    if (p.length < 2) return null;
    final h = int.tryParse(p[0]);
    final m = int.tryParse(p[1]);
    return (h == null || m == null) ? null : h * 60 + m;
  }

  static String _trim(double v) =>
      v == v.roundToDouble() ? '${v.round()}' : v.toStringAsFixed(1);

  static String _weekday(int w) =>
      const ['一', '二', '三', '四', '五', '六', '日'][w - 1];
}

class _Stat extends StatelessWidget {
  const _Stat({required this.label, required this.value, required this.unit});

  final String label;
  final String value;
  final String unit;

  @override
  Widget build(BuildContext context) {
    return SoftCard(
      colors: AppColors.plainCard,
      framed: false,
      margin: EdgeInsets.zero,
      padding: const EdgeInsets.fromLTRB(18, 16, 16, 16),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(label,
            style: const TextStyle(
                fontSize: 12.5,
                fontWeight: FontWeight.w700,
                color: AppColors.textMuted)),
        const SizedBox(height: 10),
        Row(
            crossAxisAlignment: CrossAxisAlignment.baseline,
            textBaseline: TextBaseline.alphabetic,
            children: [
              Text(value,
                  style: const TextStyle(
                      fontSize: 25,
                      fontWeight: FontWeight.w700,
                      height: 1,
                      letterSpacing: -.8,
                      color: AppColors.text)),
              const SizedBox(width: 5),
              Text(unit,
                  style:
                      const TextStyle(fontSize: 12, color: AppColors.textMuted)),
            ]),
      ]),
    );
  }
}
