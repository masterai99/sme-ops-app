import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/auth/auth_provider.dart';
import '../../core/data/approval_api.dart';
import '../../core/theme/app_theme.dart';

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

    return Scaffold(
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: () async => ref.refresh(_pendingProvider.future),
          child: pending.when(
            loading: () => const _Centered(child: CircularProgressIndicator()),
            error: (e, _) => _ErrorView(
              message: '$e',
              onRetry: () => ref.invalidate(_pendingProvider),
            ),
            data: (items) => items.isEmpty
                ? const _EmptyView()
                : ListView.builder(
                    physics: const AlwaysScrollableScrollPhysics(),
                    padding: const EdgeInsets.fromLTRB(
                        Gap.md, Gap.md, Gap.md, Gap.xl),
                    itemCount: items.length + 1,
                    itemBuilder: (_, i) {
                      if (i == 0) return _Header(count: items.length);
                      final item = items[i - 1];
                      return _ItemCard(
                        item: item,
                        busy: _busy.contains(_key(item)),
                        onDecide: (approve) => _decide(item, approve),
                      );
                    },
                  ),
          ),
        ),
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
class _Header extends StatelessWidget {
  const _Header({required this.count});

  final int count;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(Gap.xs, Gap.xs, Gap.xs, Gap.md),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('待我處理',
              style: Theme.of(context).textTheme.headlineMedium),
          const SizedBox(height: Gap.xs),
          Text('$count 件 · 最久的排在最前面',
              style: const TextStyle(fontSize: 14, color: AppColors.textMuted)),
        ],
      ),
    );
  }
}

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
    final blocked = item.isSelfApprove;

    return Container(
      margin: const EdgeInsets.only(bottom: Gap.md),
      padding: const EdgeInsets.all(Gap.md),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(children: [
            _Pill(text: item.kind.label),
            const Spacer(),
            if (item.createdAt != null)
              Text(_waited(item.createdAt!),
                  style: const TextStyle(
                      fontSize: 13, color: AppColors.textMuted)),
          ]),
          const SizedBox(height: Gap.sm),
          Text(item.title,
              style: const TextStyle(
                  fontSize: 17,
                  fontWeight: FontWeight.w700,
                  color: AppColors.text)),
          if (item.subtitle != null) ...[
            const SizedBox(height: Gap.xs),
            Text(item.subtitle!,
                style: const TextStyle(
                    fontSize: 15, color: AppColors.textSecondary, height: 1.45)),
          ],
          if (item.stepLabel != null) ...[
            const SizedBox(height: Gap.sm),
            Row(children: [
              const Icon(Icons.account_tree_outlined,
                  size: 16, color: AppColors.textMuted),
              const SizedBox(width: Gap.xs),
              Text('你這關：${item.stepLabel}',
                  style: const TextStyle(
                      fontSize: 13.5, color: AppColors.textMuted)),
            ]),
          ],
          const SizedBox(height: Gap.md),
          if (blocked)
            // 後端會擋自己簽自己的單。與其讓人按了才失敗，不如先說清楚。
            Container(
              padding: const EdgeInsets.all(Gap.sm),
              decoration: BoxDecoration(
                color: AppColors.warningSoft,
                borderRadius: BorderRadius.circular(10),
              ),
              child: const Row(children: [
                Icon(Icons.info_outline_rounded,
                    size: 18, color: AppColors.warning),
                SizedBox(width: Gap.sm),
                Expanded(
                  child: Text('這是你自己送的單，需要由其他人簽核',
                      style:
                          TextStyle(fontSize: 13.5, color: AppColors.warning)),
                ),
              ]),
            )
          else
            Row(children: [
              Expanded(
                child: SizedBox(
                  height: kTouchMin,
                  child: OutlinedButton.icon(
                    style: OutlinedButton.styleFrom(
                        foregroundColor: AppColors.danger,
                        side: const BorderSide(color: AppColors.danger)),
                    onPressed: busy ? null : () => onDecide(false),
                    icon: const Icon(Icons.undo_rounded, size: 20),
                    label: const Text('退回',
                        style: TextStyle(
                            fontSize: 16, fontWeight: FontWeight.w600)),
                  ),
                ),
              ),
              const SizedBox(width: Gap.sm),
              Expanded(
                child: SizedBox(
                  height: kTouchMin,
                  child: FilledButton.icon(
                    style: FilledButton.styleFrom(
                        backgroundColor: AppColors.success),
                    onPressed: busy ? null : () => onDecide(true),
                    icon: busy
                        ? const SizedBox(
                            width: 18,
                            height: 18,
                            child: CircularProgressIndicator(
                                strokeWidth: 2, color: Colors.white))
                        : const Icon(Icons.check_rounded, size: 20),
                    label: Text(busy ? '送出中' : '核准',
                        style: const TextStyle(
                            fontSize: 16, fontWeight: FontWeight.w700)),
                  ),
                ),
              ),
            ]),
        ],
      ),
    );
  }

  /// 等越久越該先處理，所以顯示的是「等了多久」而不是建立日期。
  static String _waited(DateTime t) {
    final d = DateTime.now().difference(t);
    if (d.inDays >= 1) return '已等 ${d.inDays} 天';
    if (d.inHours >= 1) return '已等 ${d.inHours} 小時';
    return '剛送出';
  }
}

class _Pill extends StatelessWidget {
  const _Pill({required this.text});

  final String text;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
      decoration: BoxDecoration(
        color: AppColors.primarySoft,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(text,
          style: const TextStyle(
              fontSize: 12.5,
              fontWeight: FontWeight.w700,
              color: AppColors.primary)),
    );
  }
}

class _EmptyView extends StatelessWidget {
  const _EmptyView();

  @override
  Widget build(BuildContext context) {
    return ListView(
      physics: const AlwaysScrollableScrollPhysics(),
      children: [
        SizedBox(height: MediaQuery.of(context).size.height * .22),
        const Icon(Icons.inbox_rounded, size: 64, color: AppColors.textMuted),
        const SizedBox(height: Gap.md),
        const Center(
          child: Text('目前沒有待你處理的事項',
              style: TextStyle(fontSize: 17, color: AppColors.textSecondary)),
        ),
        const SizedBox(height: Gap.xs),
        const Center(
          child: Text('下拉可重新整理',
              style: TextStyle(fontSize: 14, color: AppColors.textMuted)),
        ),
      ],
    );
  }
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
