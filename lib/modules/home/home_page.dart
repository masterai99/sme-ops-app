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
/// 卡片的規則：每類一個主色、看得到摘要、點 `›` 進細節。
/// 首頁只負責「讓你一眼知道現在有什麼事」，不做操作。
class HomePage extends ConsumerWidget {
  const HomePage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final me = ref.watch(meProvider).value;

    return Scaffold(
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: () async {
            ref.invalidate(_todayProvider);
            ref.invalidate(_pendingProvider);
          },
          child: ListView(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.fromLTRB(14, 12, 14, 24),
            children: [
              _Greeting(name: me?['name'] as String?),
              const SizedBox(height: Gap.md),
              const _ClockCard(),
              const _ScheduleCard(),
              const _PendingCard(),
            ],
          ),
        ),
      ),
    );
  }
}

class _Greeting extends StatelessWidget {
  const _Greeting({this.name});

  final String? name;

  @override
  Widget build(BuildContext context) {
    final now = DateTime.now();
    final h = now.hour;
    final greet = h < 11 ? '早安' : (h < 18 ? '午安' : '晚安');
    const week = ['一', '二', '三', '四', '五', '六', '日'];

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('$greet${name == null ? '' : '，$name'}',
            style: Theme.of(context).textTheme.headlineMedium),
        const SizedBox(height: 2),
        Text('${now.month} 月 ${now.day} 日（${week[now.weekday - 1]}）',
            style: const TextStyle(
                fontSize: 13.5,
                color: AppColors.textMuted,
                fontFamilyFallback: kMono)),
      ],
    );
  }
}

/// 打卡卡。首頁只顯示狀態，真正打卡在打卡分頁（要定位、要大按鈕）。
class _ClockCard extends ConsumerWidget {
  const _ClockCard();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final today = ref.watch(_todayProvider);

    return InfoCard(
      label: '打卡',
      icon: Icons.radio_button_checked,
      accent: AppColors.cyan,
      onTap: () => context.go('/clock'),
      child: today.when(
        loading: () => const _CardLoading(),
        error: (_, __) => const _CardError(),
        data: (d) {
          final inAt = _hhmm(d?['clock_in'] as String?);
          final outAt = _hhmm(d?['clock_out'] as String?);
          final status = d?['status'] as String?;
          return Column(
            children: [
              TeleRow('上班', inAt ?? '尚未打卡',
                  dot: inAt != null ? AppColors.green : null,
                  valueColor: inAt == null ? AppColors.textMuted : null),
              TeleRow('下班', outAt ?? (inAt == null ? '—' : '尚未打卡'),
                  dot: outAt != null ? AppColors.green : null,
                  valueColor: outAt == null ? AppColors.textMuted : null),
              if (status != null && status.isNotEmpty)
                TeleRow('狀態', status,
                    dot: status == '正常' ? AppColors.green : AppColors.yellow),
            ],
          );
        },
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

/// 今日班表卡。
class _ScheduleCard extends ConsumerWidget {
  const _ScheduleCard();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final today = ref.watch(_todayProvider);

    return InfoCard(
      label: '今日班表',
      icon: Icons.calendar_month_rounded,
      accent: AppColors.purple,
      onTap: () => context.go('/schedule'),
      child: today.when(
        loading: () => const _CardLoading(),
        error: (_, __) => const _CardError(),
        data: (d) {
          final hours = d?['total_hours'];
          return Column(
            children: [
              TeleRow('今天', Api.workDay()),
              if (hours != null && '$hours' != '0')
                TeleRow('已累計工時', '$hours h'),
            ],
          );
        },
      ),
    );
  }
}

/// 待我簽核卡。沒有待辦時整張卡不顯示 —— 首頁不該放空卡片。
class _PendingCard extends ConsumerWidget {
  const _PendingCard();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final pending = ref.watch(_pendingProvider);

    return pending.when(
      loading: () => const SizedBox.shrink(),
      error: (_, __) => const SizedBox.shrink(),
      data: (items) {
        if (items.isEmpty) return const SizedBox.shrink();

        // 依種類統計，像樣稿那樣寫成「加班×3　請假×1」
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
