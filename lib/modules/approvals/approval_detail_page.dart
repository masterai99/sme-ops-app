import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/auth/auth_provider.dart';
import '../../core/data/approval_api.dart';
import '../../core/theme/app_theme.dart';
import '../../core/theme/kit.dart';

/// 這張單的簽核鏈。
final chainProvider = FutureProvider.autoDispose
    .family<List<Map<String, dynamic>>, ({String type, int id})>((ref, k) async {
  final api = ref.watch(apiProvider);
  if (api == null) return const [];
  return api.requestChain(k.type, k.id);
});

/// 簽核詳情。
///
/// 與網頁版 `ApprovalDetailModal` 對齊：申請人、單據欄位、附件、
/// 以及**完整簽核鏈**（每一關誰、狀態、退回原因）。
///
/// 清單只給摘要讓人快速掃過；真正要決定核不核准時，需要看到全部。
class ApprovalDetailPage extends ConsumerStatefulWidget {
  const ApprovalDetailPage({super.key, required this.item});

  final PendingItem item;

  @override
  ConsumerState<ApprovalDetailPage> createState() =>
      _ApprovalDetailPageState();
}

class _ApprovalDetailPageState extends ConsumerState<ApprovalDetailPage> {
  bool _busy = false;

  @override
  Widget build(BuildContext context) {
    final item = widget.item;
    final chainType = item.kind.chainType;
    final chain = chainType == null
        ? const AsyncValue<List<Map<String, dynamic>>>.data([])
        : ref.watch(chainProvider((type: chainType, id: item.id)));

    return Scaffold(
      backgroundColor: AppColors.bg,
      body: SafeArea(
        bottom: false,
        child: Column(children: [
          _TopBar(title: '${item.kind.label}單 #${item.id}'),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.fromLTRB(18, 10, 18, 28),
              children: [
                // ── 申請人 ──
                SoftCard(
                  colors: AppColors.plainCard,
                  framed: false,
                  child: Row(children: [
                    Container(
                      width: 48,
                      height: 48,
                      alignment: Alignment.center,
                      decoration: const BoxDecoration(
                          color: AppColors.accentDim, shape: BoxShape.circle),
                      child: Text(
                        (item.applicant ?? '?').characters.first,
                        style: const TextStyle(
                            fontSize: 19,
                            fontWeight: FontWeight.w700,
                            color: AppColors.accent),
                      ),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(item.applicant ?? '未知申請人',
                              style: const TextStyle(
                                  fontSize: 17,
                                  fontWeight: FontWeight.w700,
                                  color: AppColors.text)),
                          const SizedBox(height: 2),
                          Text(_submittedAt(item),
                              style: const TextStyle(
                                  fontSize: 12.5,
                                  color: AppColors.textMuted)),
                        ],
                      ),
                    ),
                    StatusChip(item.kind.label,
                        color: AppColors.textSecondary),
                  ]),
                ),

                // ── 單據欄位 ──
                SoftCard(
                  colors: AppColors.plainCard,
                  framed: false,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Eyebrow('申請內容'),
                      const SizedBox(height: 8),
                      ..._fields(item),
                    ],
                  ),
                ),

                // ── 簽核鏈 ──
                SoftCard(
                  colors: AppColors.plainCard,
                  framed: false,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(children: [
                        const Expanded(child: Eyebrow('簽核進度')),
                        if (item.stepLabel != null)
                          Text('你這關：${item.stepLabel}',
                              style: const TextStyle(
                                  fontSize: 12,
                                  color: AppColors.textMuted)),
                      ]),
                      const SizedBox(height: 14),
                      chain.when(
                        loading: () => const Loading(),
                        error: (e, _) => Text('簽核鏈讀取失敗\n$e',
                            style: const TextStyle(
                                fontSize: 13, color: AppColors.textMuted)),
                        data: (steps) => ChainTimeline(steps: steps),
                      ),
                    ],
                  ),
                ),

                const SizedBox(height: 6),
                if (item.isSelfApprove)
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.fromLTRB(14, 12, 14, 12),
                    decoration: BoxDecoration(
                      color: AppColors.warningDim,
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: const Row(children: [
                      Icon(Icons.info_outline_rounded,
                          size: 18, color: AppColors.warning),
                      SizedBox(width: 8),
                      Expanded(
                        child: Text('這是你自己送的單，需要由其他人簽核',
                            style: TextStyle(
                                fontSize: 13, color: AppColors.warning)),
                      ),
                    ]),
                  )
                else
                  Row(children: [
                    Expanded(
                      child: PillButton('核准',
                          arrow: false,
                          expand: true,
                          busy: _busy,
                          onPressed: _busy ? null : () => _decide(true)),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: PillButton('退回',
                          primary: false,
                          arrow: false,
                          expand: true,
                          onPressed: _busy ? null : () => _decide(false)),
                    ),
                  ]),
              ],
            ),
          ),
        ]),
      ),
    );
  }

  // ───────────────────────────────────────────────────────────
  /// 把單據的原始欄位挑出可讀的顯示。
  ///
  /// 不同單別欄位不同，所以用一張對照表而不是每種單寫一個畫面。
  List<Widget> _fields(PendingItem item) {
    const labels = <String, String>{
      'type': '類別',
      'leave_type': '假別',
      'start_date': '開始',
      'end_date': '結束',
      'date': '日期',
      'start_time': '起',
      'end_time': '迄',
      'hours': '時數',
      'days': '天數',
      'amount': '金額',
      'total_amount': '金額',
      'reason': '事由',
      'note': '備註',
      'store': '門市',
      'correction_time': '補正時間',
      'planned_resign_date': '預計離職',
      'effective_date': '生效日',
    };

    final out = <Widget>[];
    for (final e in labels.entries) {
      final v = item.raw[e.key];
      if (v == null || '$v'.trim().isEmpty || '$v' == '0') continue;
      out.add(FieldRow(e.value, '$v'));
    }
    if (out.isEmpty) {
      out.add(Text(item.subtitle ?? '（無其他欄位）',
          style: const TextStyle(
              fontSize: 14, height: 1.6, color: AppColors.textSecondary)));
    }
    return out;
  }

  static String _submittedAt(PendingItem item) {
    final t = item.createdAt;
    if (t == null) return '送出時間未知';
    final d = DateTime.now().difference(t);
    final when = '${t.year}-${t.month.toString().padLeft(2, '0')}-'
        '${t.day.toString().padLeft(2, '0')} '
        '${t.hour.toString().padLeft(2, '0')}:'
        '${t.minute.toString().padLeft(2, '0')}';
    final ago = d.inDays >= 1
        ? '已等 ${d.inDays} 天'
        : (d.inHours >= 1 ? '${d.inHours} 小時前' : '剛送出');
    return '$when　·　$ago';
  }

  Future<void> _decide(bool approve) async {
    if (_busy) return;

    String? reason;
    if (!approve) {
      reason = await _askReason();
      if (reason == null) return;
    } else {
      final ok = await showDialog<bool>(
        context: context,
        builder: (ctx) => AlertDialog(
          title: const Text('確認核准'),
          content: Text(widget.item.title,
              style: const TextStyle(
                  fontSize: 15, color: AppColors.textSecondary)),
          actions: [
            TextButton(
                onPressed: () => Navigator.pop(ctx, false),
                child: const Text('取消')),
            FilledButton(
                style:
                    FilledButton.styleFrom(backgroundColor: AppColors.accent),
                onPressed: () => Navigator.pop(ctx, true),
                child: const Text('核准')),
          ],
        ),
      );
      if (ok != true) return;
    }

    setState(() => _busy = true);
    try {
      final api = ref.read(approvalApiProvider);
      if (api == null) return;
      final r =
          await api.decide(widget.item, approve: approve, reason: reason);
      if (!mounted) return;
      switch (r) {
        case DecisionOk():
          await HapticFeedback.mediumImpact();
          if (!mounted) return;
          context.pop(true);
        case DecisionFailed(:final message):
          ScaffoldMessenger.of(context)
            ..hideCurrentSnackBar()
            ..showSnackBar(SnackBar(
                backgroundColor: AppColors.danger,
                content: Text(message,
                    style: const TextStyle(color: Colors.white))));
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  /// 退回原因在同一個畫面填完就送。
  Future<String?> _askReason() async {
    final ctrl = TextEditingController();
    final r = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('退回'),
        content: Column(mainAxisSize: MainAxisSize.min, children: [
          TextField(
            controller: ctrl,
            autofocus: true,
            maxLines: 3,
            decoration: const InputDecoration(
              labelText: '退回原因（必填）',
              hintText: '申請人會看到，並可修改後重送',
              border: OutlineInputBorder(),
            ),
          ),
        ]),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx), child: const Text('取消')),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: AppColors.danger),
            onPressed: () {
              final t = ctrl.text.trim();
              if (t.isEmpty) return;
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
}

class _TopBar extends StatelessWidget {
  const _TopBar({required this.title});

  final String title;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(8, 6, 18, 6),
      child: Row(children: [
        IconButton(
          icon: const Icon(Icons.arrow_back_rounded, color: AppColors.text),
          onPressed: () => context.pop(),
        ),
        Expanded(
          child: Text(title,
              style: const TextStyle(
                  fontSize: 17,
                  fontWeight: FontWeight.w700,
                  color: AppColors.text)),
        ),
      ]),
    );
  }
}
