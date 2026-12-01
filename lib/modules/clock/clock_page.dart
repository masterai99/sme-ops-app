import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/auth/auth_provider.dart';
import '../../core/theme/app_theme.dart';

final _todayProvider = FutureProvider.autoDispose<Map<String, dynamic>?>((ref) async {
  final api = ref.watch(apiProvider);
  if (api == null) return null;
  return api.todayAttendance();
});

class ClockPage extends ConsumerWidget {
  const ClockPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final me = ref.watch(meProvider);
    final today = ref.watch(_todayProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('打卡'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () => ref.invalidate(_todayProvider),
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () async => ref.invalidate(_todayProvider),
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            _GreetingCard(name: me.value?['name'] as String?),
            const SizedBox(height: 14),
            today.when(
              loading: () => const Padding(
                padding: EdgeInsets.symmetric(vertical: 48),
                child: Center(child: CircularProgressIndicator(color: AppColors.cyan)),
              ),
              error: (e, _) => _ErrorCard(message: '$e'),
              data: (d) => _TodayCard(data: d),
            ),
            const SizedBox(height: 20),
            const _NotImplementedNote(),
          ],
        ),
      ),
    );
  }
}

class _GreetingCard extends StatelessWidget {
  const _GreetingCard({this.name});

  final String? name;

  @override
  Widget build(BuildContext context) {
    final h = DateTime.now().hour;
    final greet = h < 11 ? '早安' : (h < 18 ? '午安' : '晚安');
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Row(
          children: [
            const CircleAvatar(
              radius: 24,
              backgroundColor: AppColors.bgHover,
              child: Icon(Icons.person, color: AppColors.cyan),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('$greet，${name ?? ''}',
                      style: const TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w600,
                          color: AppColors.text)),
                  const SizedBox(height: 2),
                  Text(_todayLabel(),
                      style: const TextStyle(
                          color: AppColors.textSecondary, fontSize: 13)),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  static String _todayLabel() {
    const w = ['一', '二', '三', '四', '五', '六', '日'];
    final n = DateTime.now();
    return '${n.month}月${n.day}日（${w[n.weekday - 1]}）';
  }
}

class _TodayCard extends StatelessWidget {
  const _TodayCard({this.data});

  final Map<String, dynamic>? data;

  @override
  Widget build(BuildContext context) {
    final inAt = data?['clock_in'] as String?;
    final outAt = data?['clock_out'] as String?;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('今日出勤',
                style: TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w600,
                    color: AppColors.text)),
            const SizedBox(height: 14),
            _row('上班', inAt, AppColors.green),
            const SizedBox(height: 8),
            _row('下班', outAt, AppColors.orange),
          ],
        ),
      ),
    );
  }

  Widget _row(String label, String? value, Color color) {
    final has = value != null && value.isNotEmpty;
    return Row(
      children: [
        SizedBox(
          width: 52,
          child: Text(label,
              style: const TextStyle(color: AppColors.textSecondary, fontSize: 14)),
        ),
        Icon(has ? Icons.check_circle : Icons.remove_circle_outline,
            size: 17, color: has ? color : AppColors.textMuted),
        const SizedBox(width: 8),
        Text(has ? _hhmm(value) : '未打卡',
            style: TextStyle(
                color: has ? AppColors.text : AppColors.textMuted,
                fontSize: 15,
                fontWeight: has ? FontWeight.w600 : FontWeight.normal)),
      ],
    );
  }

  static String _hhmm(String raw) {
    final t = DateTime.tryParse(raw)?.toLocal();
    if (t == null) return raw;
    return '${t.hour.toString().padLeft(2, '0')}:${t.minute.toString().padLeft(2, '0')}';
  }
}

class _ErrorCard extends StatelessWidget {
  const _ErrorCard({required this.message});

  final String message;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Row(children: [
              Icon(Icons.error_outline, color: AppColors.red, size: 18),
              SizedBox(width: 8),
              Text('讀取失敗',
                  style: TextStyle(color: AppColors.red, fontWeight: FontWeight.w600)),
            ]),
            const SizedBox(height: 8),
            Text(message,
                style: const TextStyle(color: AppColors.textSecondary, fontSize: 12)),
          ],
        ),
      ),
    );
  }
}

/// 打卡動作本身（GPS 定位 + 門市半徑判定 + 寫入）尚未實作，
/// 先把「今日狀態」接通真實後端，確認 RPC 串接無誤後再做。
class _NotImplementedNote extends StatelessWidget {
  const _NotImplementedNote();

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppColors.bgCard,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppColors.border),
      ),
      child: const Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(Icons.construction_rounded, size: 17, color: AppColors.yellow),
          SizedBox(width: 10),
          Expanded(
            child: Text(
              '打卡按鈕（GPS 定位、門市半徑判定）尚未實作。\n'
              '此頁目前用於驗證 liff_get_today_attendance 串接是否正常。',
              style: TextStyle(
                  color: AppColors.textSecondary, fontSize: 12, height: 1.5),
            ),
          ),
        ],
      ),
    );
  }
}
