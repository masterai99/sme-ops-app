import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/auth/auth_provider.dart';
import '../../core/data/approval_api.dart';
import '../../app/shell_page.dart';
import '../../core/theme/app_theme.dart';
import '../../core/theme/kit.dart';

/// 我送出過的單與進度。一般員工沒有簽核權，這才是他們的「通知」。
final _mineProvider =
    FutureProvider.autoDispose<List<Map<String, dynamic>>>((ref) async {
  final api = ref.watch(apiProvider);
  return api == null ? const [] : api.mySubmissions();
});

final _pendingProvider =
    FutureProvider.autoDispose<List<PendingItem>>((ref) async {
  final api = ref.watch(approvalApiProvider);
  if (api == null) return const [];
  return api.fetchPending();
});

/// 待我處理。
///
/// **刻意不照抄後台那六大分組（人事／經費／排班／任務／異動／表單，共 20 個分頁）。**
/// 員工不需要知道一張單屬於哪一組，他只需要知道有東西等他處理。
/// 分組是後台的組織方式，不是使用者的 —— 在 LINE 上要點進某一組才看得到，
/// 正是這件事最容易漏單的地方。
///
/// 清單一律即時由 RPC 算出，不依賴任何通知紀錄。推播掉了也不會讓一張單消失。
class ApprovalsPage extends ConsumerStatefulWidget {
  const ApprovalsPage({super.key});

  @override
  ConsumerState<ApprovalsPage> createState() => _ApprovalsPageState();
}

class _ApprovalsPageState extends ConsumerState<ApprovalsPage> {
  /// 正在送出的單。擋重複點擊，也讓該列顯示進行中。
  final _busy = <String>{};

  String _key(PendingItem i) => '${i.kind.name}:${i.id}';

  @override
  Widget build(BuildContext context) {
    final pending = ref.watch(_pendingProvider);

    return RefreshIndicator(
      onRefresh: () async => ref.refresh(_pendingProvider.future),
      child: pending.when(
        loading: () => const _Centered(child: CircularProgressIndicator()),
        error: (e, _) => _ErrorView(
          message: '$e',
          onRetry: () => ref.invalidate(_pendingProvider),
        ),
        data: (items) {
          final mine = ref.watch(_mineProvider).value ?? const [];

          // 依單別分組。一整列不分類時，主管要自己在腦中歸類，很累。
          final groups = <String, List<PendingItem>>{};
          for (final i in items) {
            groups.putIfAbsent(_groupOf(i.kind), () => []).add(i);
          }

          return ListView(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.only(bottom: kNavSpace),
            children: [
              SafeArea(
                bottom: false,
                child: PageHeader(
                  eyebrow: items.isEmpty
                      ? '你送出的單會顯示在這裡'
                      : '最久的排在最前面',
                  title: '通知',
                  trailing: items.isEmpty
                      ? null
                      : HeadPill('待簽 ${items.length}',
                          dotColor: AppColors.warning),
                ),
              ),
              const SizedBox(height: 8),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 18),
                child: Column(children: [
                  // ── 待我處理（有簽核權才會有東西）──
                  for (final g in groups.entries) ...[
                    SectionLabel('待我處理　${g.key}',
                        trailing: '${g.value.length} 件'),
                    for (final item in g.value)
                      _ItemCard(
                        item: item,
                        busy: _busy.contains(_key(item)),
                        onDecide: (approve) => _decide(item, approve),
                      ),
                  ],

                  // ── 我送出的單 ──
                  if (mine.isNotEmpty) ...[
                    SectionLabel('我送出的單', trailing: '${mine.length} 件'),
                    for (final m in mine.take(10)) _MineRow(row: m),
                  ],

                  if (items.isEmpty && mine.isEmpty)
                    const EmptyState(
                        icon: Icons.notifications_none_outlined,
                        title: '目前沒有通知',
                        hint: '你送出的單、待你處理的事都會顯示在這裡'),
                ]),
              ),
            ],
          );
        },
      ),
    );
  }

  Future<void> _decide(PendingItem item, bool approve) async {
    final k = _key(item);
    if (_busy.contains(k)) return;

    String? reason;
    if (approve) {
      final ok = await _confirmApprove(item);
      if (ok != true) return;
    } else {
      reason = await _askReason(item);
      if (reason == null) return; // 使用者取消
    }

    setState(() => _busy.add(k));
    try {
      final api = ref.read(approvalApiProvider);
      if (api == null) {
        _toast('尚未登入', AppColors.danger, Icons.error_outline_rounded);
        return;
      }
      final r = await api.decide(item, approve: approve, reason: reason);
      switch (r) {
        case DecisionOk():
          await HapticFeedback.mediumImpact();
          ref.invalidate(_pendingProvider);
          _toast(approve ? '已核准' : '已退回', AppColors.success,
              Icons.check_circle_rounded);
        case DecisionFailed(:final message, :final code):
          // 「已被審過」「不是輪到你簽」代表畫面是舊的 —— 重讀才不會一直按不動
          if (code == 'NOT_FOUND_OR_ALREADY_PROCESSED' ||
              code == 'NOT_YOUR_TURN') {
            ref.invalidate(_pendingProvider);
          }
          _toast(message, AppColors.danger, Icons.error_outline_rounded);
      }
    } finally {
      if (mounted) setState(() => _busy.remove(k));
    }
  }

  Future<bool?> _confirmApprove(PendingItem item) {
    return showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        icon: const Icon(Icons.check_circle_outline_rounded,
            size: 36, color: AppColors.success),
        title: const Text('確認核准'),
        content: Text(
          '${item.title}\n${item.subtitle ?? ''}'.trim(),
          style: const TextStyle(fontSize: 16, color: AppColors.textSecondary),
        ),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: const Text('取消')),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: AppColors.success),
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('核准'),
          ),
        ],
      ),
    );
  }

  /// 退回原因在同一個畫面填完就送。
  /// LINE 上是「先按退回、再等你打字」的兩段式，中間斷掉就卡住了。
  Future<String?> _askReason(PendingItem item) async {
    final ctrl = TextEditingController();
    final r = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        icon: const Icon(Icons.undo_rounded, size: 36, color: AppColors.danger),
        title: const Text('退回'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(item.title,
                style: const TextStyle(
                    fontSize: 15, color: AppColors.textSecondary)),
            const SizedBox(height: Gap.md),
            TextField(
              controller: ctrl,
              autofocus: true,
              maxLines: 3,
              textInputAction: TextInputAction.done,
              decoration: const InputDecoration(
                labelText: '退回原因（必填）',
                hintText: '申請人會看到，並可修改後重送',
                border: OutlineInputBorder(),
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx), child: const Text('取消')),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: AppColors.danger),
            onPressed: () {
              final t = ctrl.text.trim();
              if (t.isEmpty) return; // 空的不讓送，不用再跳一個錯誤框
              Navigator.pop(ctx, t);
            },
            child: const Text('送出退回'),
          ),
        ],
      ),
    );
    ctrl.dispose();
    return r;
  }

  void _toast(String text, Color color, IconData icon) {
    if (!mounted) return;
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(
        backgroundColor: color,
        content: Row(children: [
          Icon(icon, color: Colors.white, size: 22),
          const SizedBox(width: Gap.sm),
          Expanded(
              child: Text(text,
                  style: const TextStyle(fontSize: 16, color: Colors.white))),
        ]),
      ));
  }
}

// ─────────────────────────────────────────────────────────────
class _ItemCard extends StatelessWidget {
  const _ItemCard({
    required this.item,
    required this.busy,
    required this.onDecide,
  });

  final PendingItem item;
  final bool busy;
  final void Function(bool approve) onDecide;

  @override
  Widget build(BuildContext context) {
    final waited = item.createdAt == null
        ? null
        : DateTime.now().difference(item.createdAt!);
    final days = waited?.inDays ?? 0;
    final hot = days >= 2;

    return SoftCard(
      colors: hot ? AppColors.sandCard : AppColors.plainCard,
      framed: hot,
      padding: const EdgeInsets.fromLTRB(18, 16, 18, 16),
      onTap: () => context.push('/approval', extra: item),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        // 第一行：單別 + 等多久
        // 清單是用來「掃」的，所以欄位要結構化 —— 誰、什麼單、多久、哪一關
        // 一眼比對得出來。人話長句留給首頁那張單一事項的卡。
        Row(children: [
          StatusChip(item.kind.label, color: _colorOf(item.kind)),
          const Spacer(),
          if (waited != null)
            Text(
              days >= 1
                  ? '已等 $days 天'
                  : (waited.inHours >= 1 ? '${waited.inHours} 小時前' : '剛送出'),
              style: TextStyle(
                fontSize: 12.5,
                fontWeight: hot ? FontWeight.w700 : FontWeight.w600,
                color: hot ? AppColors.danger : AppColors.textMuted,
              ),
            ),
        ]),
        const SizedBox(height: 10),

        // 申請人 · 單別
        Text(item.title,
            style: const TextStyle(
                fontSize: 17,
                fontWeight: FontWeight.w700,
                height: 1.3,
                color: AppColors.text)),

        // 單據內容：日期、時數、金額、事由
        if (item.subtitle != null) ...[
          const SizedBox(height: 5),
          Text(item.subtitle!,
              style: const TextStyle(
                  fontSize: 13.5,
                  height: 1.6,
                  color: AppColors.textSecondary)),
        ],

        // 我在這張單的哪一關
        if (item.stepLabel != null) ...[
          const SizedBox(height: 8),
          Row(children: [
            const Icon(Icons.account_tree_outlined,
                size: 15, color: AppColors.textMuted),
            const SizedBox(width: 5),
            Text('你這關：${item.stepLabel}',
                style: const TextStyle(
                    fontSize: 12.5, color: AppColors.textMuted)),
          ]),
        ],

        const SizedBox(height: 14),
        if (item.isSelfApprove)
          Container(
            width: double.infinity,
            padding: const EdgeInsets.fromLTRB(12, 10, 12, 10),
            decoration: BoxDecoration(
              color: AppColors.warningDim,
              borderRadius: BorderRadius.circular(12),
            ),
            child: const Row(children: [
              Icon(Icons.info_outline_rounded,
                  size: 16, color: AppColors.warning),
              SizedBox(width: 7),
              Expanded(
                child: Text('這是你自己送的單，需要由其他人簽核',
                    style:
                        TextStyle(fontSize: 12.5, color: AppColors.warning)),
              ),
            ]),
          )
        else
          Row(children: [
            PillButton('核准',
                arrow: false,
                busy: busy,
                onPressed: busy ? null : () => onDecide(true)),
            const SizedBox(width: 10),
            PillButton('退回',
                primary: false,
                arrow: false,
                onPressed: busy ? null : () => onDecide(false)),
          ]),
      ]),
    );
  }

  static Color _colorOf(ApprovalKind k) => switch (k) {
        ApprovalKind.leave => AppColors.info,
        ApprovalKind.overtime => AppColors.warning,
        ApprovalKind.correction => AppColors.accent,
        ApprovalKind.offRequest ||
        ApprovalKind.shiftSwapPeer ||
        ApprovalKind.shiftSwapManager =>
          AppColors.purple,
        _ => AppColors.pink,
      };
}

class _ErrorView extends StatelessWidget {
  const _ErrorView({required this.message, required this.onRetry});

  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return ListView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.all(Gap.lg),
      children: [
        SizedBox(height: MediaQuery.of(context).size.height * .18),
        Container(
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
                  style: const TextStyle(
                      fontSize: 14, color: AppColors.textSecondary)),
              const SizedBox(height: Gap.md),
              SizedBox(
                height: kTouchMin,
                child: FilledButton(
                    onPressed: onRetry, child: const Text('重新載入')),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _Centered extends StatelessWidget {
  const _Centered({required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) =>
      ListView(physics: const AlwaysScrollableScrollPhysics(), children: [
        SizedBox(height: MediaQuery.of(context).size.height * .35),
        Center(child: child),
      ]);
}

/// 單別 → 分類。與「＋申請」的分組一致，兩邊講同一套話。
String _groupOf(ApprovalKind k) => switch (k) {
      ApprovalKind.leave ||
      ApprovalKind.overtime ||
      ApprovalKind.correction =>
        '出勤',
      ApprovalKind.offRequest ||
      ApprovalKind.shiftSwapPeer ||
      ApprovalKind.shiftSwapManager =>
        '排班',
      ApprovalKind.resignation ||
      ApprovalKind.loa ||
      ApprovalKind.transfer ||
      ApprovalKind.headcount =>
        '人事',
      _ => '其他',
    };

/// 我送出的單：一列顯示進度，點開看完整簽核鏈。
class _MineRow extends StatelessWidget {
  const _MineRow({required this.row});

  final Map<String, dynamic> row;

  @override
  Widget build(BuildContext context) {
    final status = '${row['status'] ?? ''}';
    final color = switch (status) {
      '已核准' || '已完成' || '已核銷' => AppColors.accent,
      '已退回' || '已駁回' || '已拒絕' => AppColors.danger,
      _ => AppColors.warning,
    };
    final type = '${row['type'] ?? row['request_type'] ?? '申請'}';
    final step = row['current_step'], total = row['total_steps'];

    return SoftCard(
      framed: false,
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 14),
      child: Row(children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('$type${row['id'] == null ? '' : ' #${row['id']}'}',
                  style: const TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.w700,
                      color: AppColors.text)),
              if (row['start_date'] != null || row['date'] != null) ...[
                const SizedBox(height: 3),
                Text('${row['start_date'] ?? row['date']}',
                    style: const TextStyle(
                        fontSize: 12.5, color: AppColors.textMuted)),
              ],
            ],
          ),
        ),
        const SizedBox(width: 10),
        Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
          StatusChip(status.isEmpty ? '處理中' : status, color: color),
          if (step != null && total != null) ...[
            const SizedBox(height: 5),
            Text('第 $step 關／共 $total 關',
                style: const TextStyle(
                    fontSize: 11.5, color: AppColors.textMuted)),
          ],
        ]),
      ]),
    );
  }
}
