import 'package:flutter/material.dart';

import 'app_theme.dart';

/// 元件庫。
///
/// 視覺語言來自使用者提供的參照（星頻 ASTRO8）。造成質感差距的是這幾件事，
/// 不是顏色：
///
///   卡片有柔和漸層底、左上角柔光、內嵌細框 —— 不是平白色
///   黑色膠囊按鈕壓在柔底上，對比強
///   卡片內有層次：小標籤 · 補充 → 大標題 → 內文 → 動作
///   圓角大、暖色基調、浮起的導覽
///
/// 另外一點同樣重要：**標題用人話寫完整句子**。
/// 「待我處理 4 件」不如「王建豪的加班單等你 2 天了」。

// ─────────────────────────────────────────────────────────────
// 卡片
// ─────────────────────────────────────────────────────────────

/// 柔光漸層卡。整個設計的基礎元件。
class SoftCard extends StatelessWidget {
  const SoftCard({
    super.key,
    required this.child,
    this.colors = AppColors.plainCard,
    this.framed = true,
    this.padding = const EdgeInsets.fromLTRB(22, 22, 22, 22),
    this.margin = const EdgeInsets.only(bottom: 14),
    this.onTap,
  });

  final Widget child;

  /// 三階漸層。[AppColors] 裡有預設幾組。
  final List<Color> colors;

  /// 內嵌細框。小卡（純白底）通常不需要。
  final bool framed;

  final EdgeInsets padding;
  final EdgeInsets margin;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: margin,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(24),
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: colors,
        ),
        boxShadow: const [
          BoxShadow(
              color: Color(0x0F17150F), blurRadius: 18, offset: Offset(0, 6)),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(24),
        child: Material(
          color: Colors.transparent,
          child: InkWell(
            onTap: onTap,
            child: Stack(children: [
              // 左上角柔光。卡片的空氣感來自光源方向，不是整片平塗。
              Positioned.fill(
                child: DecoratedBox(
                  decoration: BoxDecoration(
                    gradient: RadialGradient(
                      center: const Alignment(-.75, -1),
                      radius: 1.25,
                      colors: [
                        Colors.white.withValues(alpha: .72),
                        Colors.white.withValues(alpha: 0),
                      ],
                    ),
                  ),
                ),
              ),
              Container(
                margin: framed ? const EdgeInsets.all(8) : EdgeInsets.zero,
                decoration: framed
                    ? BoxDecoration(
                        borderRadius: BorderRadius.circular(17),
                        border: Border.all(
                            color: Colors.white.withValues(alpha: .9),
                            width: 1.2),
                      )
                    : null,
                padding: padding,
                child: child,
              ),
            ]),
          ),
        ),
      ),
    );
  }
}

/// 卡片頂端的小標籤：「今日打卡 · 班表 13:00 – 22:00」
class Eyebrow extends StatelessWidget {
  const Eyebrow(this.label, {super.key, this.detail, this.color});

  final String label;
  final String? detail;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final c = color ?? AppColors.textSecondary;
    return Row(children: [
      Flexible(
        child: Text(label,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
                fontSize: 12.5, fontWeight: FontWeight.w700, color: c)),
      ),
      if (detail != null) ...[
        Text('　·　',
            style:
                TextStyle(fontSize: 12.5, color: c.withValues(alpha: .55))),
        Flexible(
          child: Text(detail!,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                  fontSize: 12.5,
                  fontWeight: FontWeight.w600,
                  color: c.withValues(alpha: .78))),
        ),
      ],
    ]);
  }
}

/// 卡片大標題。用人話寫完整句子。
class CardTitle extends StatelessWidget {
  const CardTitle(this.text, {super.key, this.size = 21});

  final String text;
  final double size;

  @override
  Widget build(BuildContext context) => Text(text,
      style: TextStyle(
          fontSize: size,
          fontWeight: FontWeight.w700,
          height: 1.35,
          letterSpacing: -.3,
          color: AppColors.text));
}

/// 卡片內文。
class CardBody extends StatelessWidget {
  const CardBody(this.text, {super.key});

  final String text;

  @override
  Widget build(BuildContext context) => Text(text,
      style: const TextStyle(
          fontSize: 14, height: 1.7, color: AppColors.textSecondary));
}

// ─────────────────────────────────────────────────────────────
// 按鈕
// ─────────────────────────────────────────────────────────────

/// 膠囊按鈕。主要動作是黑底白字，次要是白底黑字。
class PillButton extends StatelessWidget {
  const PillButton(
    this.label, {
    super.key,
    required this.onPressed,
    this.primary = true,
    this.arrow = true,
    this.busy = false,
    this.color,
    this.expand = false,
  });

  final String label;
  final VoidCallback? onPressed;

  /// true＝黑底白字
  final bool primary;

  final bool arrow;
  final bool busy;

  /// 覆寫底色（例如危險動作用磚紅）
  final Color? color;

  /// 撐滿整列
  final bool expand;

  @override
  Widget build(BuildContext context) {
    final bg = color ?? (primary ? AppColors.text : Colors.white);
    final fg = primary || color != null ? Colors.white : AppColors.text;
    final enabled = onPressed != null && !busy;

    final content = Row(
      mainAxisSize: expand ? MainAxisSize.max : MainAxisSize.min,
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        if (busy)
          SizedBox(
              width: 16,
              height: 16,
              child: CircularProgressIndicator(strokeWidth: 2, color: fg))
        else ...[
          Text(label,
              style: TextStyle(
                  fontSize: 15, fontWeight: FontWeight.w700, color: fg)),
          if (arrow) ...[
            const SizedBox(width: 8),
            Icon(Icons.arrow_forward_rounded, size: 17, color: fg),
          ],
        ],
      ],
    );

    return Opacity(
      opacity: enabled ? 1 : .5,
      child: Material(
        color: bg,
        borderRadius: BorderRadius.circular(999),
        child: InkWell(
          borderRadius: BorderRadius.circular(999),
          onTap: enabled ? onPressed : null,
          child: Container(
            height: 48,
            padding: EdgeInsets.symmetric(horizontal: expand ? 0 : 22),
            alignment: Alignment.center,
            child: content,
          ),
        ),
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────
// 小元件
// ─────────────────────────────────────────────────────────────

/// 狀態藥丸。
class StatusChip extends StatelessWidget {
  const StatusChip(this.text,
      {super.key, this.color, this.filled = false, this.icon});

  final String text;
  final Color? color;

  /// 實心（用在需要被看到的，例如「1 件逾期」）
  final bool filled;

  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    final c = color ?? AppColors.textSecondary;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3.5),
      decoration: BoxDecoration(
        color: filled ? c : AppColors.dimOf(c),
        borderRadius: BorderRadius.circular(999),
      ),
      child: Row(mainAxisSize: MainAxisSize.min, children: [
        if (icon != null) ...[
          Icon(icon, size: 13, color: filled ? Colors.white : c),
          const SizedBox(width: 4),
        ],
        Text(text,
            style: TextStyle(
                fontSize: 11.5,
                fontWeight: FontWeight.w700,
                color: filled ? Colors.white : c)),
      ]),
    );
  }
}

/// 白底的狀態膠囊，用在頁首右上角。
class HeadPill extends StatelessWidget {
  const HeadPill(this.text, {super.key, this.dotColor});

  final String text;
  final Color? dotColor;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.fromLTRB(12, 6, 14, 6),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: AppColors.border),
      ),
      child: Row(mainAxisSize: MainAxisSize.min, children: [
        if (dotColor != null) ...[
          Container(
            width: 7,
            height: 7,
            decoration:
                BoxDecoration(color: dotColor, shape: BoxShape.circle),
          ),
          const SizedBox(width: 7),
        ],
        Text(text,
            style: const TextStyle(
                fontSize: 12.5,
                fontWeight: FontWeight.w600,
                color: AppColors.text)),
      ]),
    );
  }
}

/// 快捷圓鈕。常用的東西不用捲就按得到。
class QuickItem extends StatelessWidget {
  const QuickItem({
    super.key,
    required this.icon,
    required this.label,
    required this.bg,
    this.onTap,
  });

  final IconData icon;
  final String label;
  final Color bg;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(999),
      child: Column(children: [
        Container(
          width: 56,
          height: 56,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: bg,
            shape: BoxShape.circle,
            border: Border.all(color: Colors.white, width: 2),
            boxShadow: const [
              BoxShadow(
                  color: Color(0x0F17150F),
                  blurRadius: 10,
                  offset: Offset(0, 4)),
            ],
          ),
          child: Icon(icon, size: 23, color: AppColors.textSecondary),
        ),
        const SizedBox(height: 7),
        Text(label,
            style: const TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w600,
                color: AppColors.textSecondary)),
      ]),
    );
  }
}

/// 「標籤 — 數值」一列。細線分隔，不用卡片。
class InfoRow extends StatelessWidget {
  const InfoRow(
    this.label,
    this.value, {
    super.key,
    this.dot,
    this.valueColor,
    this.strong = false,
  });

  final String label;
  final String value;
  final Color? dot;
  final Color? valueColor;
  final bool strong;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 7),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(label,
            style: TextStyle(
                fontSize: 14,
                fontWeight: strong ? FontWeight.w700 : FontWeight.w400,
                color:
                    strong ? AppColors.text : AppColors.textSecondary)),
        const Spacer(),
        if (dot != null)
          Container(
            width: 7,
            height: 7,
            margin: const EdgeInsets.only(top: 6, right: 7),
            decoration: BoxDecoration(color: dot, shape: BoxShape.circle),
          ),
        Flexible(
          child: Text(value,
              textAlign: TextAlign.right,
              style: TextStyle(
                  fontSize: strong ? 15.5 : 14,
                  fontWeight: FontWeight.w700,
                  color: valueColor ?? AppColors.text)),
        ),
      ]),
    );
  }
}

/// 區段標題。
class SectionLabel extends StatelessWidget {
  const SectionLabel(this.text, {super.key, this.trailing, this.onTap});

  final String text;
  final String? trailing;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(4, 18, 4, 10),
      child: Row(children: [
        Text(text,
            style: const TextStyle(
                fontSize: 15,
                fontWeight: FontWeight.w700,
                color: AppColors.text)),
        const Spacer(),
        if (trailing != null)
          InkWell(
            onTap: onTap,
            borderRadius: BorderRadius.circular(8),
            child: Padding(
              padding:
                  const EdgeInsets.symmetric(horizontal: 4, vertical: 2),
              child: Row(children: [
                Text(trailing!,
                    style: const TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w600,
                        color: AppColors.textSecondary)),
                const Icon(Icons.chevron_right_rounded,
                    size: 17, color: AppColors.textMuted),
              ]),
            ),
          ),
      ]),
    );
  }
}

/// 頁首：日期 + 大標題 + 右上狀態。
class PageHeader extends StatelessWidget {
  const PageHeader({
    super.key,
    required this.title,
    this.eyebrow,
    this.trailing,
  });

  final String title;
  final String? eyebrow;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(18, 10, 18, 0),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Expanded(
            child: eyebrow == null
                ? const SizedBox(height: 18)
                : Padding(
                    padding: const EdgeInsets.only(top: 4),
                    child: Text(eyebrow!,
                        style: const TextStyle(
                            fontSize: 13, color: AppColors.textMuted)),
                  ),
          ),
          if (trailing != null) trailing!,
        ]),
        const SizedBox(height: 8),
        Text(title,
            style: const TextStyle(
                fontSize: 27,
                fontWeight: FontWeight.w700,
                letterSpacing: -.5,
                height: 1.2,
                color: AppColors.text)),
      ]),
    );
  }
}

/// 空狀態。
class EmptyState extends StatelessWidget {
  const EmptyState({
    super.key,
    required this.icon,
    required this.title,
    this.hint,
  });

  final IconData icon;
  final String title;
  final String? hint;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 46, horizontal: 24),
      child: Column(children: [
        Icon(icon, size: 42, color: AppColors.textMuted),
        const SizedBox(height: 14),
        Text(title,
            textAlign: TextAlign.center,
            style: const TextStyle(
                fontSize: 15,
                fontWeight: FontWeight.w700,
                color: AppColors.textSecondary)),
        if (hint != null) ...[
          const SizedBox(height: 5),
          Text(hint!,
              textAlign: TextAlign.center,
              style: const TextStyle(
                  fontSize: 13, height: 1.6, color: AppColors.textMuted)),
        ],
      ]),
    );
  }
}

/// 載入中。
class Loading extends StatelessWidget {
  const Loading({super.key});

  @override
  Widget build(BuildContext context) => const Padding(
        padding: EdgeInsets.symmetric(vertical: 14),
        child: Center(
          child: SizedBox(
              height: 20,
              width: 20,
              child: CircularProgressIndicator(strokeWidth: 2)),
        ),
      );
}

// ─────────────────────────────────────────────────────────────
// 簽核鏈
// ─────────────────────────────────────────────────────────────

/// 一關的狀態。對應 `liff_get_request_chain` 回傳的 status 欄位。
enum StepState {
  completed,
  current,
  rejected,
  pending;

  static StepState parse(String? s) => switch (s) {
        'completed' => StepState.completed,
        'current' => StepState.current,
        'rejected' => StepState.rejected,
        _ => StepState.pending,
      };

  Color get color => switch (this) {
        StepState.completed => AppColors.accent,
        StepState.current => AppColors.warning,
        StepState.rejected => AppColors.danger,
        StepState.pending => AppColors.textMuted,
      };

  String get label => switch (this) {
        StepState.completed => '已核准',
        StepState.current => '簽核中',
        StepState.rejected => '已退回',
        StepState.pending => '等待中',
      };

  IconData get icon => switch (this) {
        StepState.completed => Icons.check_rounded,
        StepState.current => Icons.more_horiz_rounded,
        StepState.rejected => Icons.close_rounded,
        StepState.pending => Icons.circle_outlined,
      };
}

/// 簽核鏈時間軸。
///
/// 與網頁版 `ApprovalDetailModal` 的右欄同一份資料：每一關是誰、什麼狀態、
/// 被退回的原因。申請人最常問的就是「我的單卡在哪」，這個直接回答。
class ChainTimeline extends StatelessWidget {
  const ChainTimeline({super.key, required this.steps});

  final List<Map<String, dynamic>> steps;

  @override
  Widget build(BuildContext context) {
    if (steps.isEmpty) {
      return const Text('此單沒有簽核鏈設定',
          style: TextStyle(fontSize: 13.5, color: AppColors.textMuted));
    }
    return Column(
      children: [
        for (var i = 0; i < steps.length; i++)
          _Step(
            row: steps[i],
            isLast: i == steps.length - 1,
            index: i + 1,
          ),
      ],
    );
  }
}

class _Step extends StatelessWidget {
  const _Step({required this.row, required this.isLast, required this.index});

  final Map<String, dynamic> row;
  final bool isLast;
  final int index;

  @override
  Widget build(BuildContext context) {
    final st = StepState.parse(row['status'] as String?);
    final reason = row['reject_reason'] as String?;
    final name = '${row['name'] ?? '未指定'}';
    final label = '${row['label'] ?? '第 $index 關'}';

    return IntrinsicHeight(
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        // 左側：圓點 + 連接線
        Column(children: [
          Container(
            width: 26,
            height: 26,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: st == StepState.pending
                  ? AppColors.track
                  : AppColors.dimOf(st.color),
              shape: BoxShape.circle,
              border: Border.all(
                  color: st == StepState.current
                      ? st.color
                      : Colors.transparent,
                  width: 1.6),
            ),
            child: Icon(st.icon, size: 15, color: st.color),
          ),
          if (!isLast)
            Expanded(
              child: Container(
                width: 2,
                margin: const EdgeInsets.symmetric(vertical: 3),
                color: AppColors.border,
              ),
            ),
        ]),
        const SizedBox(width: 12),
        // 右側：這一關的內容
        Expanded(
          child: Padding(
            padding: EdgeInsets.only(bottom: isLast ? 0 : 18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(children: [
                  Expanded(
                    child: Text(label,
                        style: const TextStyle(
                            fontSize: 14.5,
                            fontWeight: FontWeight.w700,
                            color: AppColors.text)),
                  ),
                  Text(st.label,
                      style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                          color: st.color)),
                ]),
                const SizedBox(height: 2),
                Text(name,
                    style: const TextStyle(
                        fontSize: 13, color: AppColors.textSecondary)),
                if (st == StepState.rejected &&
                    reason != null &&
                    reason.trim().isNotEmpty) ...[
                  const SizedBox(height: 7),
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.fromLTRB(11, 8, 11, 8),
                    decoration: BoxDecoration(
                      color: AppColors.dangerDim,
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Text('退回原因：$reason',
                        style: const TextStyle(
                            fontSize: 12.5,
                            height: 1.6,
                            color: AppColors.danger)),
                  ),
                ],
              ],
            ),
          ),
        ),
      ]),
    );
  }
}

/// 欄位列。詳情頁用來顯示單據的動態欄位。
class FieldRow extends StatelessWidget {
  const FieldRow(this.label, this.value, {super.key});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 7),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        SizedBox(
          width: 86,
          child: Text(label,
              style: const TextStyle(
                  fontSize: 13.5, color: AppColors.textMuted)),
        ),
        Expanded(
          child: Text(value,
              style: const TextStyle(
                  fontSize: 14.5,
                  height: 1.5,
                  fontWeight: FontWeight.w600,
                  color: AppColors.text)),
        ),
      ]),
    );
  }
}

// ─────────────────────────────────────────────────────────────
// 退回原因
// ─────────────────────────────────────────────────────────────

/// 問退回原因。回傳 null 代表使用者取消。
///
/// **controller 必須由對話框自己持有。** 先前的寫法是在 `await showDialog`
/// 之後立刻 `ctrl.dispose()` —— 但那個 Future 在對話框「開始關閉」時就回傳了，
/// 關閉動畫還在跑、裡面的 TextField 還活著，於是變成依賴一個已銷毀的物件，
/// 觸發 `_dependents.isEmpty` 斷言整頁紅屏。
Future<String?> askRejectReason(
  BuildContext context, {
  String title = '退回',
  String? subject,
}) {
  return showDialog<String>(
    context: context,
    builder: (_) => _RejectDialog(title: title, subject: subject),
  );
}

class _RejectDialog extends StatefulWidget {
  const _RejectDialog({required this.title, this.subject});

  final String title;
  final String? subject;

  @override
  State<_RejectDialog> createState() => _RejectDialogState();
}

class _RejectDialogState extends State<_RejectDialog> {
  final _ctrl = TextEditingController();
  bool _empty = true;

  @override
  void initState() {
    super.initState();
    _ctrl.addListener(() {
      final e = _ctrl.text.trim().isEmpty;
      if (e != _empty) setState(() => _empty = e);
    });
  }

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      backgroundColor: AppColors.surface,
      shape:
          RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
      title: Text(widget.title,
          style: const TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.w700,
              color: AppColors.text)),
      content: Column(mainAxisSize: MainAxisSize.min, children: [
        if (widget.subject != null) ...[
          Align(
            alignment: Alignment.centerLeft,
            child: Text(widget.subject!,
                style: const TextStyle(
                    fontSize: 14, color: AppColors.textSecondary)),
          ),
          const SizedBox(height: 12),
        ],
        TextField(
          controller: _ctrl,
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
            onPressed: () => Navigator.pop(context),
            child: const Text('取消')),
        FilledButton(
          style: FilledButton.styleFrom(backgroundColor: AppColors.danger),
          // 空的就不給送，不用再跳一個錯誤框
          onPressed: _empty
              ? null
              : () => Navigator.pop(context, _ctrl.text.trim()),
          child: const Text('送出退回'),
        ),
      ],
    );
  }
}
