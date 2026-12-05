import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../app/shell_page.dart';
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

final _balanceProvider =
    FutureProvider.autoDispose<List<Map<String, dynamic>>>((ref) async {
  final api = ref.watch(apiProvider);
  return api == null ? const [] : api.myLeaveBalances();
});

/// 特休額度（§38 單一真相）。見 [Api.annualEntitlement]。
final _annualProvider =
    FutureProvider.autoDispose<Map<String, dynamic>?>((ref) async {
  final api = ref.watch(apiProvider);
  return api?.annualEntitlement();
});

final _pendingProvider =
    FutureProvider.autoDispose<List<PendingItem>>((ref) async {
  final api = ref.watch(approvalApiProvider);
  return api == null ? const [] : api.fetchPending();
});

/// 首頁。
///
/// 一個首頁、權限驅動 —— 不是每個角色一套畫面。
/// 首頁只回答一件事：**現在有什麼事要我做**。
class HomePage extends ConsumerWidget {
  const HomePage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final me = ref.watch(meProvider).value;
    final today = ref.watch(_todayProvider).value;
    final now = DateTime.now();
    final h = now.hour;
    final greet = h < 11 ? '早安' : (h < 18 ? '午安' : '晚安');
    const week = ['日', '一', '二', '三', '四', '五', '六'];

    final inAt = _hhmm(today?['clock_in'] as String?);
    final outAt = _hhmm(today?['clock_out'] as String?);
    final (statusText, statusColor) = switch ((inAt, outAt)) {
      (null, _) => ('尚未上班', AppColors.warning),
      (_, null) => ('上班中', AppColors.accent),
      _ => ('今日完成', AppColors.textMuted),
    };

    return RefreshIndicator(
      onRefresh: () async {
        ref.invalidate(_todayProvider);
        ref.invalidate(_scheduleProvider);
        ref.invalidate(_balanceProvider);
        ref.invalidate(_annualProvider);
        ref.invalidate(_pendingProvider);
      },
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: EdgeInsets.only(bottom: kNavSpace),
        children: [
          SafeArea(
            bottom: false,
            child: PageHeader(
              eyebrow: '${now.month} 月 ${now.day} 日　星期${week[now.weekday % 7]}',
              title: '$greet${me?['name'] == null ? '' : '，${me!['name']}'}',
              trailing: HeadPill(statusText, dotColor: statusColor),
            ),
          ),
          const SizedBox(height: 18),
          const _Quick(),
          const SizedBox(height: 20),
          const Padding(
            padding: EdgeInsets.symmetric(horizontal: 18),
            child: Column(children: [
              _ClockCard(),
              _PendingCard(),
              _TodayRow(),
            ]),
          ),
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

// ─────────────────────────────────────────────────────────────
class _Quick extends StatelessWidget {
  const _Quick();

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 92,
      child: ListView(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 18),
        children: [
          QuickItem(
              icon: Icons.event_note_outlined,
              label: '班表',
              bg: AppColors.infoDim,
              onTap: () => context.go('/schedule')),
          const SizedBox(width: 18),
          QuickItem(
              icon: Icons.beach_access_outlined,
              label: '請假',
              bg: AppColors.purpleDim,
              onTap: () => context.go('/requests')),
          const SizedBox(width: 18),
          QuickItem(
              icon: Icons.more_time_outlined,
              label: '加班',
              bg: AppColors.warningDim,
              onTap: () => context.go('/requests')),
          const SizedBox(width: 18),
          QuickItem(
              icon: Icons.account_balance_wallet_outlined,
              label: '薪資',
              bg: AppColors.accentDim,
              onTap: () => context.go('/salary')),
          const SizedBox(width: 18),
          QuickItem(
              icon: Icons.fingerprint_outlined,
              label: '補打卡',
              bg: AppColors.pinkDim,
              onTap: () => context.go('/requests')),
        ],
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────
class _ClockCard extends ConsumerWidget {
  const _ClockCard();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final d = ref.watch(_todayProvider).value;
    final sched = ref.watch(_scheduleProvider).value ?? const [];
    final inAt = HomePage._hhmm(d?['clock_in'] as String?);
    final outAt = HomePage._hhmm(d?['clock_out'] as String?);
    final shift = _shift(sched, Api.workDay());

    final done = inAt != null && outAt != null;
    final action = inAt == null ? '上班打卡' : (done ? null : '下班打卡');

    return SoftCard(
      colors: AppColors.greenCard,
      onTap: () => context.go('/clock'),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Eyebrow('今日打卡',
            detail: shift == null ? null : '班表 $shift',
            color: AppColors.accent),
        const SizedBox(height: 12),
        Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
          Text(inAt ?? '—',
              style: const TextStyle(
                  fontSize: 44,
                  fontWeight: FontWeight.w700,
                  height: 1,
                  letterSpacing: -1.5,
                  color: AppColors.text)),
          const SizedBox(width: 10),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.only(bottom: 5),
              child: Text(
                  inAt == null
                      ? '今天還沒打卡'
                      : (done ? '下班 $outAt　·　今日完成' : '已上班　·　尚未打下班卡'),
                  style: const TextStyle(
                      fontSize: 13.5, color: AppColors.textSecondary)),
            ),
          ),
        ]),
        if (action != null) ...[
          const SizedBox(height: 18),
          Row(children: [
            PillButton(action, onPressed: () => context.go('/clock')),
            const SizedBox(width: 10),
            PillButton('外出',
                primary: false,
                arrow: false,
                onPressed: () => context.go('/clock')),
          ]),
        ],
      ]),
    );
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
}

// ─────────────────────────────────────────────────────────────
/// 待我處理。
///
/// 標題用**人話寫成完整句子**：「王建豪的加班單等你 2 天了」
/// 比「待我處理 4 件」有用 —— 後者還要自己點進去才知道是什麼事。
class _PendingCard extends ConsumerWidget {
  const _PendingCard();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final items = ref.watch(_pendingProvider).value ?? const <PendingItem>[];
    if (items.isEmpty) return const SizedBox.shrink();

    final first = items.first;
    final waited = first.createdAt == null
        ? 0
        : DateTime.now().difference(first.createdAt!).inDays;
    final overdue = items
        .where((i) =>
            i.createdAt != null &&
            DateTime.now().difference(i.createdAt!).inDays >= 2)
        .length;

    final who = first.applicant ?? '有人';
    final headline = waited >= 1
        ? '$who的${first.kind.label}單等你 $waited 天了'
        : '$who送了一張${first.kind.label}單';

    return SoftCard(
      colors: AppColors.sandCard,
      onTap: () => context.go('/inbox'),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Expanded(
            child: Eyebrow('待我處理',
                detail: '${items.length} 件', color: AppColors.warning),
          ),
          if (overdue > 0)
            StatusChip('$overdue 件逾期',
                color: AppColors.danger, filled: true),
        ]),
        const SizedBox(height: 12),
        CardTitle(headline),
        if (first.subtitle != null) ...[
          const SizedBox(height: 8),
          CardBody(first.subtitle!),
        ],
        const SizedBox(height: 18),
        Row(children: [
          PillButton('去簽核', onPressed: () => context.go('/inbox')),
          const SizedBox(width: 10),
          if (items.length > 1)
            PillButton('看全部 ${items.length} 件',
                primary: false,
                arrow: false,
                onPressed: () => context.go('/inbox')),
        ]),
      ]),
    );
  }
}

// ─────────────────────────────────────────────────────────────
class _TodayRow extends ConsumerWidget {
  const _TodayRow();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final sched = ref.watch(_scheduleProvider).value ?? const [];
    final balances = ref.watch(_balanceProvider).value ?? const [];
    final ent = ref.watch(_annualProvider).value;

    final today = _ClockCard._shift(sched, Api.workDay()) ?? '休';

    // 特休剩餘 = 額度 − 已用。
    //
    // 額度取 §38 那支 RPC（網頁版與 LIFF 的同一個真相），不要拿
    // leave_balances 的 total_days 自己加減 —— 那欄可能是舊週年期的殘留。
    // 已用天數仍從 leave_balances 的 annual 列取。
    //
    // 注意 `leave_type` 是英文代碼 `annual`，不是「特休」；
    // 之前比對中文字串，這張卡永遠顯示「—」。
    final annual =
        balances.where((b) => '${b['leave_type']}' == 'annual').toList();
    final used = annual.isEmpty ? 0 : _num(annual.first['used_days']);
    final isPt = ent?['is_pt'] == true;
    final quota = _num(ent?[isPt ? 'pt_hours' : 'ft_days']);
    final hasQuota = ent != null && ent['ok'] != false;
    final remain =
        hasQuota ? (quota - used).toStringAsFixed(isPt ? 0 : 1) : null;
    final unit = isPt ? '小時' : '天';

    return Row(children: [
      Expanded(
        child: _Mini(
          label: '今天班表',
          value: today == '休' ? '休' : today.split(' – ').first,
          sub: today == '休' ? '沒有排班' : '至 ${today.split(' – ').last}',
          onTap: () => context.go('/schedule'),
        ),
      ),
      const SizedBox(width: 13),
      Expanded(
        child: _Mini(
          label: '特休剩餘',
          value: remain ?? '—',
          sub: remain == null ? '尚無資料' : unit,
          onTap: () => context.go('/more'),
        ),
      ),
    ]);
  }

  static num _num(dynamic v) => v is num ? v : (num.tryParse('${v ?? 0}') ?? 0);
}

class _Mini extends StatelessWidget {
  const _Mini({
    required this.label,
    required this.value,
    required this.sub,
    this.onTap,
  });

  final String label;
  final String value;
  final String sub;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return SoftCard(
      framed: false,
      onTap: onTap,
      padding: const EdgeInsets.fromLTRB(18, 17, 16, 17),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(label,
            style: const TextStyle(
                fontSize: 12.5,
                fontWeight: FontWeight.w700,
                color: AppColors.textMuted)),
        const SizedBox(height: 12),
        Text(value,
            style: const TextStyle(
                fontSize: 25,
                fontWeight: FontWeight.w700,
                height: 1,
                letterSpacing: -.8,
                color: AppColors.text)),
        const SizedBox(height: 5),
        Text(sub,
            style: const TextStyle(
                fontSize: 11.5, color: AppColors.textMuted)),
      ]),
    );
  }
}
