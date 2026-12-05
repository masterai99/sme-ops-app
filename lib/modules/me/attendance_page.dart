import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../app/shell_page.dart';
import '../../core/auth/auth_provider.dart';
import '../../core/theme/app_theme.dart';
import '../../core/theme/kit.dart';
import 'me_scaffold.dart';

final _attendanceProvider = FutureProvider.autoDispose
    .family<List<Map<String, dynamic>>, String>((ref, ym) async {
  final api = ref.watch(apiProvider);
  if (api == null) return const [];
  return api.myAttendanceMonth(ym);
});

final _schedProvider = FutureProvider.autoDispose
    .family<List<Map<String, dynamic>>, String>((ref, ym) async {
  final api = ref.watch(apiProvider);
  if (api == null) return const [];
  return api.myScheduleMonth(ym);
});

/// 出勤紀錄。
///
/// 一天一列，對照當天班表 —— 只列打卡時間的話，看不出「這天是不是遲到」，
/// 而那正是大家會來查這一頁的原因。
class AttendancePage extends ConsumerStatefulWidget {
  const AttendancePage({super.key});

  @override
  ConsumerState<AttendancePage> createState() => _AttendancePageState();
}

class _AttendancePageState extends ConsumerState<AttendancePage> {
  late DateTime _month = _thisMonth();

  static DateTime _thisMonth() {
    final n = DateTime.now();
    return DateTime(n.year, n.month);
  }

  String get _ym => '${_month.year}-${_month.month.toString().padLeft(2, '0')}';

  @override
  Widget build(BuildContext context) {
    final rows = ref.watch(_attendanceProvider(_ym));
    final sched = ref.watch(_schedProvider(_ym)).value ?? const [];

    return MeScaffold(
      title: '出勤紀錄',
      eyebrow: '打卡與班表對照',
      onRefresh: () async {
        ref.invalidate(_attendanceProvider(_ym));
        ref.invalidate(_schedProvider(_ym));
      },
      top: MonthBar(
        label: '${_month.year} 年 ${_month.month} 月',
        onPrev: () =>
            setState(() => _month = DateTime(_month.year, _month.month - 1)),
        onNext: () =>
            setState(() => _month = DateTime(_month.year, _month.month + 1)),
      ),
      children: [
        rows.when(
          loading: () => const Padding(
              padding: EdgeInsets.symmetric(vertical: 60), child: Loading()),
          error: (e, _) => EmptyState(
              icon: Icons.cloud_off_rounded, title: '讀取失敗', hint: '$e'),
          data: (list) {
            if (list.isEmpty) {
              return const EmptyState(
                  icon: Icons.fact_check_outlined,
                  title: '這個月還沒有打卡紀錄',
                  hint: '打卡後會出現在這裡');
            }
            final shifts = {
              for (final s in sched)
                '${s['sched_date']}':
                    '${_hhmm(s['start_time']) ?? ''} – ${_hhmm(s['end_time']) ?? ''}',
            };
            final sorted = [...list]
              ..sort((a, b) => '${b['date']}'.compareTo('${a['date']}'));

            final lateCount =
                sorted.where((r) => r['is_late'] == true).length;
            final hours = sorted.fold<double>(
                0, (a, r) => a + (_num(r['total_hours']).toDouble()));

            return Column(children: [
              Row(children: [
                Expanded(
                    child: _Stat(
                        label: '出勤天數',
                        value: '${sorted.length}',
                        unit: '天')),
                const SizedBox(width: 13),
                Expanded(
                    child: _Stat(
                        label: '總工時',
                        value: _trim(hours),
                        unit: '小時',
                        warn: false)),
                const SizedBox(width: 13),
                Expanded(
                    child: _Stat(
                        label: '遲到',
                        value: '$lateCount',
                        unit: '次',
                        warn: lateCount > 0)),
              ]),
              const SizedBox(height: 18),
              SoftCard(
                colors: AppColors.plainCard,
                framed: false,
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
                child: Column(children: [
                  for (final r in sorted)
                    _DayRow(record: r, shift: shifts['${r['date']}']),
                ]),
              ),
              const SizedBox(height: kNavSpace),
            ]);
          },
        ),
      ],
    );
  }

  static String? _hhmm(dynamic v) {
    final s = '${v ?? ''}';
    if (s.isEmpty || s == 'null') return null;
    return s.length >= 5 ? s.substring(0, 5) : s;
  }

  static num _num(dynamic v) => v is num ? v : (num.tryParse('${v ?? 0}') ?? 0);

  static String _trim(double v) =>
      v == v.roundToDouble() ? '${v.round()}' : v.toStringAsFixed(1);
}

class _DayRow extends StatelessWidget {
  const _DayRow({required this.record, this.shift});

  final Map<String, dynamic> record;
  final String? shift;

  @override
  Widget build(BuildContext context) {
    final r = record;
    final date = DateTime.tryParse('${r['date']}');
    final inAt = _AttendancePageState._hhmm(r['clock_in']);
    final outAt = _AttendancePageState._hhmm(r['clock_out']);
    final late = r['is_late'] == true;
    final outing = '${r['clock_in_mode']}' == 'outing';
    final status = '${r['status'] ?? ''}';

    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 9),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        SizedBox(
          width: 52,
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(date == null ? '—' : '${date.month}/${date.day}',
                style: const TextStyle(
                    fontSize: 14.5,
                    fontWeight: FontWeight.w700,
                    color: AppColors.text)),
            Text(date == null ? '' : _weekday(date.weekday),
                style: const TextStyle(
                    fontSize: 11.5, color: AppColors.textMuted)),
          ]),
        ),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              Text('${inAt ?? '—'}　→　${outAt ?? '未打卡'}',
                  style: TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w600,
                    color:
                        outAt == null ? AppColors.danger : AppColors.text,
                  )),
              if (outing) ...[
                const SizedBox(width: 8),
                const StatusChip('外出', color: AppColors.info),
              ],
            ]),
            if (shift != null) ...[
              const SizedBox(height: 2),
              Text('班表 $shift',
                  style: const TextStyle(
                      fontSize: 12, color: AppColors.textMuted)),
            ],
          ]),
        ),
        const SizedBox(width: 8),
        if (late)
          const StatusChip('遲到', color: AppColors.warning)
        else if (status.isNotEmpty && status != '正常')
          StatusChip(status, color: AppColors.textSecondary)
        else
          Text(
              '${_AttendancePageState._trim(_AttendancePageState._num(r['total_hours']).toDouble())} h',
              style: const TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                  color: AppColors.textSecondary)),
      ]),
    );
  }

  static String _weekday(int w) =>
      '週${const ['一', '二', '三', '四', '五', '六', '日'][w - 1]}';
}

class _Stat extends StatelessWidget {
  const _Stat({
    required this.label,
    required this.value,
    required this.unit,
    this.warn = false,
  });

  final String label;
  final String value;
  final String unit;
  final bool warn;

  @override
  Widget build(BuildContext context) {
    return SoftCard(
      colors: AppColors.plainCard,
      framed: false,
      margin: EdgeInsets.zero,
      padding: const EdgeInsets.fromLTRB(14, 14, 12, 14),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(label,
            style: const TextStyle(
                fontSize: 11.5,
                fontWeight: FontWeight.w700,
                color: AppColors.textMuted)),
        const SizedBox(height: 9),
        Row(
            crossAxisAlignment: CrossAxisAlignment.baseline,
            textBaseline: TextBaseline.alphabetic,
            children: [
              Text(value,
                  style: TextStyle(
                      fontSize: 22,
                      fontWeight: FontWeight.w700,
                      height: 1,
                      letterSpacing: -.6,
                      color: warn ? AppColors.warning : AppColors.text)),
              const SizedBox(width: 3),
              Text(unit,
                  style: const TextStyle(
                      fontSize: 11, color: AppColors.textMuted)),
            ]),
      ]),
    );
  }
}
