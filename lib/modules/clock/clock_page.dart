import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/auth/auth_provider.dart';
import '../../core/theme/app_theme.dart';

final _todayProvider =
    FutureProvider.autoDispose<Map<String, dynamic>?>((ref) async {
  final api = ref.watch(apiProvider);
  if (api == null) return null;
  return api.todayAttendance();
});

/// 打卡頁。
///
/// 設計原則：整頁只有一個主動作。打開 App → 一眼看到該按什麼 → 按下去 → 結束。
/// 其餘資訊（排班、門市）只做輔助，不與主按鈕爭搶注意力。
class ClockPage extends ConsumerWidget {
  const ClockPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final me = ref.watch(meProvider);
    final today = ref.watch(_todayProvider);

    return Scaffold(
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: () async => ref.invalidate(_todayProvider),
          child: ListView(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.fromLTRB(Gap.lg, Gap.md, Gap.lg, Gap.xl),
            children: [
              _Header(name: me.value?['name'] as String?),
              const SizedBox(height: Gap.xl),
              today.when(
                loading: () => const _LoadingBlock(),
                error: (e, _) => _ErrorBlock(message: '$e'),
                data: (d) => _ClockBlock(data: d),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────
// 頁首：問候 + 日期。字級大、資訊少。
// ─────────────────────────────────────────────────────────────
class _Header extends StatelessWidget {
  const _Header({this.name});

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
        const SizedBox(height: Gap.xs),
        Text('${now.month} 月 ${now.day} 日（${week[now.weekday - 1]}）',
            style: Theme.of(context).textTheme.bodyMedium),
      ],
    );
  }
}

// ─────────────────────────────────────────────────────────────
// 主區塊：一顆大按鈕 + 今日時間
// ─────────────────────────────────────────────────────────────
class _ClockBlock extends StatelessWidget {
  const _ClockBlock({this.data});

  final Map<String, dynamic>? data;

  @override
  Widget build(BuildContext context) {
    final inAt = _hhmm(data?['clock_in'] as String?);
    final outAt = _hhmm(data?['clock_out'] as String?);

    // 還沒上班 → 上班卡；已上班未下班 → 下班卡；都打完 → 今日完成
    final phase = inAt == null
        ? _Phase.clockIn
        : (outAt == null ? _Phase.clockOut : _Phase.done);

    return Column(
      children: [
        _BigButton(phase: phase),
        const SizedBox(height: Gap.xl),
        _TimeRow(inAt: inAt, outAt: outAt),
        if (data?['shift'] != null) ...[
          const SizedBox(height: Gap.md),
          _ShiftNote(shift: '${data!['shift']}', store: data?['store'] as String?),
        ],
      ],
    );
  }

  static String? _hhmm(String? raw) {
    if (raw == null || raw.isEmpty) return null;
    final t = DateTime.tryParse(raw)?.toLocal();
    if (t == null) return raw;
    return '${t.hour.toString().padLeft(2, '0')}:${t.minute.toString().padLeft(2, '0')}';
  }
}

enum _Phase { clockIn, clockOut, done }

/// 全頁唯一的主動作。刻意做到 180dp 高 —— 戶外、趕時間、手濕都按得到。
class _BigButton extends StatelessWidget {
  const _BigButton({required this.phase});

  final _Phase phase;

  @override
  Widget build(BuildContext context) {
    final (label, icon, color) = switch (phase) {
      _Phase.clockIn => ('上班打卡', Icons.login_rounded, AppColors.primary),
      _Phase.clockOut => ('下班打卡', Icons.logout_rounded, AppColors.warning),
      _Phase.done => ('今日已完成', Icons.check_circle_rounded, AppColors.success),
    };
    final enabled = phase != _Phase.done;

    return Semantics(
      button: enabled,
      label: label,
      child: Material(
        color: enabled ? color : AppColors.successSoft,
        borderRadius: BorderRadius.circular(24),
        child: InkWell(
          borderRadius: BorderRadius.circular(24),
          onTap: enabled ? () => _notReady(context) : null,
          child: SizedBox(
            height: 180,
            width: double.infinity,
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(icon,
                    size: 56,
                    color: enabled ? Colors.white : AppColors.success),
                const SizedBox(height: Gap.md),
                Text(label,
                    style: TextStyle(
                      fontSize: 24,
                      fontWeight: FontWeight.w700,
                      color: enabled ? Colors.white : AppColors.success,
                    )),
              ],
            ),
          ),
        ),
      ),
    );
  }

  /// GPS 定位與 clock-in Edge Function 串接尚未完成，先明確告知而非假裝成功。
  void _notReady(BuildContext context) {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('打卡功能尚未接上，施工中')),
    );
  }
}

/// 今日上下班時間。顏色 + 圖示 + 文字三重表達，不單靠顏色。
class _TimeRow extends StatelessWidget {
  const _TimeRow({this.inAt, this.outAt});

  final String? inAt;
  final String? outAt;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Expanded(
            child: _TimeCard(
                label: '上班',
                time: inAt,
                icon: Icons.login_rounded,
                color: AppColors.primary)),
        const SizedBox(width: Gap.md),
        Expanded(
            child: _TimeCard(
                label: '下班',
                time: outAt,
                icon: Icons.logout_rounded,
                color: AppColors.warning)),
      ],
    );
  }
}

class _TimeCard extends StatelessWidget {
  const _TimeCard({
    required this.label,
    required this.time,
    required this.icon,
    required this.color,
  });

  final String label;
  final String? time;
  final IconData icon;
  final Color color;

  @override
  Widget build(BuildContext context) {
    final has = time != null;
    return Container(
      padding: const EdgeInsets.symmetric(vertical: Gap.lg, horizontal: Gap.md),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.border),
      ),
      child: Column(
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, size: 18, color: has ? color : AppColors.textMuted),
              const SizedBox(width: Gap.sm),
              Text(label,
                  style: const TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.w600,
                      color: AppColors.textSecondary)),
            ],
          ),
          const SizedBox(height: Gap.sm),
          Text(time ?? '未打卡',
              style: TextStyle(
                fontSize: has ? 28 : 18,
                fontWeight: FontWeight.w700,
                color: has ? AppColors.text : AppColors.textMuted,
                fontFeatures: const [FontFeature.tabularFigures()],
              )),
        ],
      ),
    );
  }
}

class _ShiftNote extends StatelessWidget {
  const _ShiftNote({required this.shift, this.store});

  final String shift;
  final String? store;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(Gap.md),
      decoration: BoxDecoration(
        color: AppColors.surfaceAlt,
        borderRadius: BorderRadius.circular(14),
      ),
      child: Row(
        children: [
          const Icon(Icons.event_note_rounded,
              size: 20, color: AppColors.textSecondary),
          const SizedBox(width: Gap.sm),
          Expanded(
            child: Text(
              store == null ? '今日班別：$shift' : '今日班別：$shift · $store',
              style: const TextStyle(
                  fontSize: 15, color: AppColors.textSecondary),
            ),
          ),
        ],
      ),
    );
  }
}

class _LoadingBlock extends StatelessWidget {
  const _LoadingBlock();

  @override
  Widget build(BuildContext context) {
    return const Padding(
      padding: EdgeInsets.symmetric(vertical: 72),
      child: Center(child: CircularProgressIndicator()),
    );
  }
}

class _ErrorBlock extends StatelessWidget {
  const _ErrorBlock({required this.message});

  final String message;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(Gap.lg),
      decoration: BoxDecoration(
        color: AppColors.dangerSoft,
        borderRadius: BorderRadius.circular(16),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Row(children: [
            Icon(Icons.error_outline_rounded, color: AppColors.danger),
            SizedBox(width: Gap.sm),
            Text('讀取失敗',
                style: TextStyle(
                    fontSize: 17,
                    fontWeight: FontWeight.w700,
                    color: AppColors.danger)),
          ]),
          const SizedBox(height: Gap.sm),
          Text(message,
              style:
                  const TextStyle(fontSize: 14, color: AppColors.textSecondary)),
        ],
      ),
    );
  }
}
