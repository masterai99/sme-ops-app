import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/auth/auth_provider.dart';
import '../../core/data/api.dart';
import '../../core/data/approval_api.dart';
import '../../core/theme/app_theme.dart';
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

final _myRequestsProvider =
    FutureProvider.autoDispose<List<Map<String, dynamic>>>((ref) async {
  final api = ref.watch(apiProvider);
  return api == null ? const [] : api.myLeaves();
});

final _pendingProvider =
    FutureProvider.autoDispose<List<PendingItem>>((ref) async {
  final api = ref.watch(approvalApiProvider);
  return api == null ? const [] : api.fetchPending();
});

/// 首頁。
///
/// 一個首頁、權限驅動 —— 不是每個角色一套畫面。一人多職（店長兼稽核、
/// 主管兼業務）在角色制下會卡死，卡牆則是自動疊加。
///
/// 首頁只回答一件事：**現在有什麼事要我做**。所以順序是
/// 打卡（每天一定會用）→ 待我處理（有才出現）→ 今天的班 → 我送出的單。
class HomePage extends ConsumerWidget {
  const HomePage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final me = ref.watch(meProvider).value;
    final now = DateTime.now();
    final h = now.hour;
    final greet = h < 11 ? '早安' : (h < 18 ? '午安' : '晚安');
    const week = ['一', '二', '三', '四', '五', '六', '日'];

    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            PageHeader(
              title: '$greet${me?['name'] == null ? '' : '，${me!['name']}'}',
              subtitle: [
                me?['store'],
                '${now.month}/${now.day}（${week[now.weekday - 1]}）',
              ].where((e) => e != null).join('　·　'),
            ),
            Expanded(
              child: RefreshIndicator(
                onRefresh: () async {
                  ref.invalidate(_todayProvider);
                  ref.invalidate(_scheduleProvider);
                  ref.invalidate(_myRequestsProvider);
                  ref.invalidate(_pendingProvider);
                },
                child: ListView(
                  physics: const AlwaysScrollableScrollPhysics(),
                  padding: const EdgeInsets.fromLTRB(14, 14, 14, 28),
                  children: const [
                    _ClockCard(),
                    _PendingCard(),
                    _ScheduleCard(),
                    _MyRequestsCard(),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────
/// 打卡。首頁的第一順位 —— 每天一定會用到的只有這個。
class _ClockCard extends ConsumerWidget {
  const _ClockCard();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final d = ref.watch(_todayProvider).value;
    final inAt = _hhmm(d?['clock_in'] as String?);
    final outAt = _hhmm(d?['clock_out'] as String?);

    final (label, color, action) = switch ((inAt, outAt)) {
      (null, _) => ('尚未上班打卡', AppColors.orange, '上班打卡'),
      (_, null) => ('上班中', AppColors.green, '下班打卡'),
      _ => ('今日已完成', AppColors.textSecondary, null),
    };

    return WidgetCard(
      title: '今日打卡',
      icon: Icons.fingerprint_rounded,
      accent: color == AppColors.textSecondary ? AppColors.cyan : color,
      trailing: StatusChip(label, color: color),
      child: Column(
        children: [
          Row(children: [
            Expanded(
                child: _Stamp(
                    label: '上班', time: inAt, color: AppColors.green)),
            Container(width: 1, height: 38, color: AppColors.border),
            Expanded(
                child: _Stamp(
                    label: '下班', time: outAt, color: AppColors.orange)),
          ]),
          if (action != null) ...[
            const SizedBox(height: 14),
            ActionButton(
              label: action,
              icon: Icons.touch_app_rounded,
              color: color,
              onPressed: () => context.go('/clock'),
            ),
          ],
        ],
      ),
    );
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

class _Stamp extends StatelessWidget {
  const _Stamp({required this.label, required this.time, required this.color});

  final String label;
  final String? time;
  final Color color;

  @override
  Widget build(BuildContext context) {
    final has = time != null;
    return Column(children: [
      Text(label,
          style: const TextStyle(
              fontSize: 12.5,
              fontWeight: FontWeight.w700,
              color: AppColors.textMuted)),
      const SizedBox(height: 3),
      Text(time ?? '—',
          style: TextStyle(
              fontSize: 26,
              fontWeight: FontWeight.w800,
              height: 1.15,
              color: has ? AppColors.text : AppColors.textMuted)),
    ]);
  }
}

// ─────────────────────────────────────────────────────────────
/// 待我處理。沒有待辦就整張不顯示 —— 首頁不放空卡片。
class _PendingCard extends ConsumerWidget {
  const _PendingCard();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final items = ref.watch(_pendingProvider).value ?? const <PendingItem>[];
    if (items.isEmpty) return const SizedBox.shrink();

    final overdue = items
        .where((i) =>
            i.createdAt != null &&
            DateTime.now().difference(i.createdAt!).inDays >= 2)
        .toList();
    final first = (overdue.isNotEmpty ? overdue : items).first;
    final isHot = overdue.isNotEmpty;
    final waited = first.createdAt == null
        ? null
        : DateTime.now().difference(first.createdAt!).inDays;

    return WidgetCard(
      title: '待我處理',
      icon: Icons.assignment_turned_in_rounded,
      accent: isHot ? AppColors.red : AppColors.orange,
      trailing: CardMeta('全部 ${items.length} 件', onTap: () => context.go('/inbox')),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (isHot)
            const GroupHeader(Urgency.overdue)
          else
            const GroupHeader(Urgency.today),
          TaskCard(
            title: first.title,
            source: first.kind.label,
            sourceColor: _colorOf(first.kind),
            step: first.stepLabel == null ? null : '你這關：${first.stepLabel}',
            hot: isHot,
            big: true,
            chips: [
              if (waited != null)
                StatusChip(
                    waited >= 1 ? '已等 $waited 天' : '今天送出的',
                    color: waited >= 2 ? AppColors.red : AppColors.orange,
                    icon: Icons.schedule_rounded),
              if (first.isSelfApprove)
                const StatusChip('你自己的單', icon: Icons.person_outline_rounded),
            ],
            how: first.subtitle ?? '點開看內容後決定要不要通過',
            primary: ActionButton(
              label: '去處理',
              small: true,
              onPressed: () => context.go('/inbox'),
            ),
          ),
          if (items.length > 1)
            Padding(
              padding: const EdgeInsets.only(top: 2),
              child: Text('還有 ${items.length - 1} 件',
                  style: const TextStyle(
                      fontSize: 12.5, color: AppColors.textMuted)),
            ),
        ],
      ),
    );
  }

  static Color _colorOf(ApprovalKind k) => switch (k) {
        ApprovalKind.leave => AppColors.blue,
        ApprovalKind.overtime => AppColors.orange,
        ApprovalKind.correction => AppColors.cyan,
        ApprovalKind.offRequest || ApprovalKind.shiftSwapPeer ||
        ApprovalKind.shiftSwapManager =>
          AppColors.purple,
        _ => AppColors.pink,
      };
}

// ─────────────────────────────────────────────────────────────
class _ScheduleCard extends ConsumerWidget {
  const _ScheduleCard();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final sched = ref.watch(_scheduleProvider);

    return WidgetCard(
      title: '我的班表',
      icon: Icons.calendar_month_rounded,
      accent: AppColors.purple,
      trailing: CardMeta('看整月', onTap: () => context.go('/schedule')),
      child: sched.when(
        loading: () => const _Loading(),
        error: (_, __) => const _Err(),
        data: (rows) {
          final today = Api.workDay();
          final t1 = _shift(rows, today);
          final t2 = _shift(rows, _plus(today, 1));
          return Column(children: [
            InfoRow('今天', t1,
                valueColor: t1 == '休' ? AppColors.textMuted : null),
            InfoRow('明天', t2,
                valueColor: t2 == '休' ? AppColors.textMuted : null),
          ]);
        },
      ),
    );
  }

  static String _shift(List<Map<String, dynamic>> rows, String date) {
    for (final r in rows) {
      if ('${r['sched_date']}'.startsWith(date)) {
        final s = r['start_time'], e = r['end_time'];
        if (s == null || e == null) return '休';
        return '${_t(s)} – ${_t(e)}';
      }
    }
    return '休';
  }

  static String _t(dynamic v) {
    final s = '$v';
    return s.length >= 5 ? s.substring(0, 5) : s;
  }

  static String _plus(String ymd, int days) {
    final d = DateTime.parse(ymd).add(Duration(days: days));
    return '${d.year}-${d.month.toString().padLeft(2, '0')}-'
        '${d.day.toString().padLeft(2, '0')}';
  }
}

// ─────────────────────────────────────────────────────────────
class _MyRequestsCard extends ConsumerWidget {
  const _MyRequestsCard();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final rows = ref.watch(_myRequestsProvider).value ?? const [];
    if (rows.isEmpty) return const SizedBox.shrink();

    return WidgetCard(
      title: '我送出的單',
      icon: Icons.outbox_rounded,
      accent: AppColors.blue,
      trailing: CardMeta('全部', onTap: () => context.go('/inbox')),
      child: Column(
        children: [
          for (final r in rows.take(3))
            InfoRow(
              '${r['type'] ?? '申請'} #${r['id']}',
              '${r['status'] ?? ''}',
              dot: switch ('${r['status']}') {
                '已核准' => AppColors.green,
                '已退回' || '駁回' => AppColors.red,
                _ => AppColors.orange,
              },
            ),
        ],
      ),
    );
  }
}

class _Loading extends StatelessWidget {
  const _Loading();

  @override
  Widget build(BuildContext context) => const Padding(
        padding: EdgeInsets.symmetric(vertical: 8),
        child: SizedBox(
            height: 18,
            width: 18,
            child: CircularProgressIndicator(strokeWidth: 2)),
      );
}

class _Err extends StatelessWidget {
  const _Err();

  @override
  Widget build(BuildContext context) => const Text('讀取失敗，下拉可重試',
      style: TextStyle(fontSize: 13, color: AppColors.textMuted));
}
