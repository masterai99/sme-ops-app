import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../app/shell_page.dart';
import '../../core/auth/auth_provider.dart';
import '../../core/theme/app_theme.dart';
import '../../core/theme/kit.dart';
import 'me_scaffold.dart';

final _submissionsProvider =
    FutureProvider.autoDispose<List<Map<String, dynamic>>>((ref) async {
  final api = ref.watch(apiProvider);
  return api == null ? const [] : api.mySubmissions();
});

/// 我送出的單的簽核鏈。展開時才去拿。
final _chainProvider = FutureProvider.autoDispose
    .family<List<Map<String, dynamic>>, ({String type, int id})>(
        (ref, k) async {
  final api = ref.watch(apiProvider);
  if (api == null) return const [];
  return api.requestChain(k.type, k.id);
});

/// 我的申請進度。
///
/// 「卡在誰那邊」是送出單據之後唯一真正想知道的事，所以展開就直接給
/// 整條簽核鏈，而不是只給一個狀態字。
class SubmissionsPage extends ConsumerWidget {
  const SubmissionsPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final rows = ref.watch(_submissionsProvider);

    return MeScaffold(
      title: '我的申請進度',
      eyebrow: '我送出的單',
      onRefresh: () async => ref.invalidate(_submissionsProvider),
      children: [
        rows.when(
          loading: () => const Padding(
              padding: EdgeInsets.symmetric(vertical: 60), child: Loading()),
          error: (e, _) => EmptyState(
              icon: Icons.cloud_off_rounded, title: '讀取失敗', hint: '$e'),
          data: (list) {
            if (list.isEmpty) {
              return const EmptyState(
                  icon: Icons.timeline_rounded,
                  title: '還沒有送出任何單',
                  hint: '從「＋申請」送出後會出現在這裡');
            }
            final pending = list.where(_isOpen).toList();
            final closed = list.where((r) => !_isOpen(r)).toList();
            return Column(children: [
              if (pending.isNotEmpty) ...[
                const SectionLabel('處理中'),
                for (final r in pending) _Card(row: r),
              ],
              if (closed.isNotEmpty) ...[
                const SectionLabel('已結案'),
                for (final r in closed) _Card(row: r),
              ],
              const SizedBox(height: kNavSpace),
            ]);
          },
        ),
      ],
    );
  }

  static bool _isOpen(Map<String, dynamic> r) {
    final s = '${r['status'] ?? ''}';
    return s.contains('待') || s.contains('簽核中') || s.contains('申請中');
  }
}

class _Card extends ConsumerStatefulWidget {
  const _Card({required this.row});

  final Map<String, dynamic> row;

  @override
  ConsumerState<_Card> createState() => _CardState();
}

class _CardState extends ConsumerState<_Card> {
  bool _open = false;

  @override
  Widget build(BuildContext context) {
    final r = widget.row;
    final status = '${r['status'] ?? ''}';
    final type = '${r['type'] ?? '申請'}';
    final id = (r['id'] as num?)?.toInt();
    final step = (r['current_step'] as num?)?.toInt();
    final total = (r['total_steps'] as num?)?.toInt();
    final chainType = _chainType(type);

    return SoftCard(
      colors: AppColors.plainCard,
      framed: false,
      padding: const EdgeInsets.fromLTRB(18, 15, 16, 15),
      onTap: chainType == null || id == null
          ? null
          : () => setState(() => _open = !_open),
      child: Column(children: [
        Row(children: [
          Expanded(
            child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('$type${id == null ? '' : ' #$id'}',
                      style: const TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w700,
                          color: AppColors.text)),
                  const SizedBox(height: 3),
                  Text(_when(r),
                      style: const TextStyle(
                          fontSize: 12.5, color: AppColors.textMuted)),
                ]),
          ),
          Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
            StatusChip(status.isEmpty ? '處理中' : status,
                color: _statusColor(status)),
            if (step != null && total != null && total > 0) ...[
              const SizedBox(height: 5),
              Text('第 $step 關／共 $total 關',
                  style: const TextStyle(
                      fontSize: 11.5, color: AppColors.textMuted)),
            ],
          ]),
        ]),
        if (_open && chainType != null && id != null) ...[
          const SizedBox(height: 16),
          const Divider(height: 1, color: AppColors.border),
          const SizedBox(height: 14),
          ref.watch(_chainProvider((type: chainType, id: id))).when(
                loading: () => const Loading(),
                error: (e, _) => Text('簽核鏈讀取失敗',
                    style: const TextStyle(
                        fontSize: 13, color: AppColors.textMuted)),
                data: (steps) => steps.isEmpty
                    ? const Text('這張單沒有簽核鏈紀錄',
                        style: TextStyle(
                            fontSize: 13, color: AppColors.textMuted))
                    : ChainTimeline(steps: steps),
              ),
        ],
      ]),
    );
  }

  static String _when(Map<String, dynamic> r) {
    for (final k in const ['start_date', 'date', 'created_at']) {
      final v = '${r[k] ?? ''}';
      if (v.isNotEmpty && v != 'null') {
        return v.length > 10 ? v.substring(0, 10) : v;
      }
    }
    return '';
  }

  static Color _statusColor(String s) {
    if (s.contains('核准') || s.contains('通過')) return AppColors.accent;
    if (s.contains('退回') || s.contains('駁回')) return AppColors.danger;
    return AppColors.warning;
  }

  /// 單據名稱 → `liff_get_request_chain` 吃的 type。
  /// 不在清單上的（例如自訂表單）就不展開，而不是送一個它不認得的字串。
  static String? _chainType(String type) {
    if (type.contains('假') && !type.contains('加班')) return 'leave';
    if (type.contains('加班')) return 'overtime';
    if (type.contains('補打卡') || type.contains('補登')) return 'correction';
    if (type.contains('出差')) return 'trip';
    if (type.contains('費用')) return 'expense_request';
    return null;
  }
}
