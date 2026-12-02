import 'dart:async';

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
  return api.myScheduleMonth(
      '${now.year}-${now.month.toString().padLeft(2, '0')}');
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

/// 首頁 —— 一面卡牆。
///
/// 照 `Downloads/威士威App首頁mockup.html`：**不是每個角色一套畫面，
/// 而是一個首頁、權限驅動**。一人多職（店長兼稽核、主管兼業務）在角色制下
/// 會卡死，卡牆則是自動疊加 —— 有哪些權限就多長幾張卡。
///
/// 版面三層：白底 header → 白底問候 → 光暈底上的卡牆。
/// 每張卡左緣一條主色直條，整面牆靠它一眼分辨類別。
class HomePage extends ConsumerWidget {
  const HomePage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final me = ref.watch(meProvider).value;
    final pending = ref.watch(_pendingProvider).value ?? const <PendingItem>[];

    final now = DateTime.now();
    final h = now.hour;
    final greet = h < 11 ? '早安' : (h < 18 ? '午安' : '晚安');
    const week = ['一', '二', '三', '四', '五', '六', '日'];

    return Scaffold(
      body: GlowBackground(
        child: SafeArea(
          bottom: false,
          child: Column(
            children: [
              AppHeader(
                unread: pending.length,
                onBell: () => context.go('/inbox'),
              ),
              GreetBlock(
                hi: '$greet${me?['name'] == null ? '' : '，${me!['name']}'}',
                sub: [
                  me?['store'],
                  '${now.month} 月 ${now.day} 日（${week[now.weekday - 1]}）',
                ].where((e) => e != null).join(' · '),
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
                    padding: const EdgeInsets.fromLTRB(14, 14, 14, 24),
                    children: const [
                      _ClockCard(),
                      _ScheduleCard(),
                      _MyRequestsCard(),
                      _PendingCard(),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// 打卡卡。圓環是整個首頁的視覺重心；真正要定位的打卡在打卡分頁。
class _ClockCard extends ConsumerStatefulWidget {
  const _ClockCard();

  @override
  ConsumerState<_ClockCard> createState() => _ClockCardState();
}

class _ClockCardState extends ConsumerState<_ClockCard> {
  late Timer _tick;
  DateTime _now = DateTime.now();

  @override
  void initState() {
    super.initState();
    // 時鐘要會走，不然那個大數字只是裝飾
    _tick = Timer.periodic(const Duration(seconds: 1), (_) {
      if (mounted) setState(() => _now = DateTime.now());
    });
  }

  @override
  void dispose() {
    _tick.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final today = ref.watch(_todayProvider);
    final d = today.value;
    final inAt = _hhmm(d?['clock_in'] as String?);
    final outAt = _hhmm(d?['clock_out'] as String?);

    final done = inAt != null && outAt != null;
    final label = inAt == null ? '上班' : (outAt == null ? '下班' : '完成');
    final icon = inAt == null
        ? Icons.login_rounded
        : (outAt == null ? Icons.logout_rounded : Icons.check_rounded);
    final accent = done
        ? AppColors.green
        : (inAt == null ? AppColors.cyan : AppColors.orange);

    final hm = '${_2(_now.hour)}:${_2(_now.minute)}';
    final ss = ':${_2(_now.second)}';

    return InfoCard(
      label: '打卡',
      icon: Icons.radio_button_checked,
      accent: accent,
      onTap: () => context.go('/clock'),
      child: PunchRing(
        label: label,
        icon: icon,
        time: hm,
        seconds: ss,
        accent: accent,
        onTap: () => context.go('/clock'),
        meta: [
          TextSpan(text: '上班 '),
          TextSpan(
              text: inAt ?? '尚未打卡',
              style: const TextStyle(
                  fontWeight: FontWeight.w700, color: AppColors.text)),
          const TextSpan(text: '　下班 '),
          TextSpan(
              text: outAt ?? '尚未打卡',
              style: const TextStyle(
                  fontWeight: FontWeight.w700, color: AppColors.text)),
          if (d?['status'] != null) TextSpan(text: '\n狀態 ${d!['status']}'),
        ],
      ),
    );
  }

  static String _2(int v) => v.toString().padLeft(2, '0');

  static String? _hhmm(String? raw) {
    if (raw == null || raw.isEmpty) return null;
    if (RegExp(r'^\d{1,2}:\d{2}').hasMatch(raw)) {
      final p = raw.split(':');
      return '${p[0].padLeft(2, '0')}:${p[1].substring(0, 2)}';
    }
    final t = DateTime.tryParse(raw)?.toLocal();
    if (t == null) return raw;
    return '${_2(t.hour)}:${_2(t.minute)}';
  }
}

/// 今日班表卡。
class _ScheduleCard extends ConsumerWidget {
  const _ScheduleCard();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final sched = ref.watch(_scheduleProvider);

    return InfoCard(
      label: '今日班表',
      icon: Icons.calendar_month_rounded,
      accent: AppColors.purple,
      onTap: () => context.go('/schedule'),
      child: sched.when(
        loading: () => const _CardLoading(),
        error: (_, __) => const _CardError(),
        data: (rows) {
          final today = Api.workDay();
          final tomorrow = _plus(today, 1);
          return Column(children: [
            TeleRow('今天', _shift(rows, today)),
            TeleRow('明天', _shift(rows, tomorrow),
                valueColor: _shift(rows, tomorrow) == '休'
                    ? AppColors.textMuted
                    : null),
            TeleRow('本月排班', '${rows.where((r) => r['start_time'] != null).length} 天'),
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
        return '${_t(s)}–${_t(e)}';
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

/// 我的申請進度。
class _MyRequestsCard extends ConsumerWidget {
  const _MyRequestsCard();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final reqs = ref.watch(_myRequestsProvider);

    return reqs.maybeWhen(
      data: (rows) {
        if (rows.isEmpty) return const SizedBox.shrink();
        return InfoCard(
          label: '我的申請進度',
          icon: Icons.inventory_2_outlined,
          accent: AppColors.blue,
          onTap: () => context.go('/inbox'),
          child: Column(
            children: [
              for (final r in rows.take(3))
                TeleRow(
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
      },
      orElse: () => const SizedBox.shrink(),
    );
  }
}

/// 待我簽核卡。沒有待辦時整張卡不顯示 —— 首頁不該放空卡片。
class _PendingCard extends ConsumerWidget {
  const _PendingCard();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final pending = ref.watch(_pendingProvider);

    return pending.maybeWhen(
      data: (items) {
        if (items.isEmpty) return const SizedBox.shrink();

        final byKind = <String, int>{};
        for (final i in items) {
          byKind[i.kind.label] = (byKind[i.kind.label] ?? 0) + 1;
        }
        final breakdown =
            byKind.entries.map((e) => '${e.key}×${e.value}').join('　');

        final oldest = items.first.createdAt;
        final waited = oldest == null
            ? ''
            : ' · 最久已等 ${DateTime.now().difference(oldest).inDays} 天';

        return InfoCard(
          label: '待我簽核',
          icon: Icons.edit_note_rounded,
          accent: AppColors.orange,
          level: CardLevel.manager,
          onTap: () => context.go('/inbox'),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              BigNum(
                value: '${items.length}',
                unit: '張待簽$waited',
                accent: AppColors.orange,
              ),
              SubLine(breakdown),
            ],
          ),
        );
      },
      orElse: () => const SizedBox.shrink(),
    );
  }
}

class _CardLoading extends StatelessWidget {
  const _CardLoading();

  @override
  Widget build(BuildContext context) => const Padding(
        padding: EdgeInsets.symmetric(vertical: 10),
        child: SizedBox(
          height: 18,
          width: 18,
          child: CircularProgressIndicator(strokeWidth: 2),
        ),
      );
}

class _CardError extends StatelessWidget {
  const _CardError();

  @override
  Widget build(BuildContext context) => const Text('讀取失敗，下拉可重試',
      style: TextStyle(fontSize: 13.5, color: AppColors.textMuted));
}
