import 'package:flutter/material.dart';

import 'app_theme.dart';

/// 元件庫。
///
/// 照 2026-08-21 的「員工待辦_新版」樣稿 —— 那一版把早期的終端機風
/// （等寬字、點線對齊、大寫寬字距標籤）整個丟掉，改成：
///
///   小藥丸標來源 · 狀態 chip · 人話說明框 · 整排主色按鈕 · 依急迫度分組
///
/// 那份樣稿的重點不只是好看，而是**把術語翻成人話、把在等別人的事分開**。
/// 畫面漂亮但看不懂要做什麼，對門市員工沒有用。

// ─────────────────────────────────────────────────────────────
// 容器
// ─────────────────────────────────────────────────────────────

/// 一個區塊。白卡、16 圓角、極淡陰影。
class WidgetCard extends StatelessWidget {
  const WidgetCard({
    super.key,
    required this.title,
    required this.child,
    this.icon,
    this.trailing,
    this.accent = AppColors.cyan,
    this.padding = const EdgeInsets.all(16),
  });

  final String title;
  final IconData? icon;

  /// 右上角的補充（「今天 2 / 5 完成」「全部 ›」）
  final Widget? trailing;

  final Color accent;
  final Widget child;
  final EdgeInsets padding;

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: padding,
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: AppColors.border),
        boxShadow: const [
          BoxShadow(
              color: Color(0x0A0F172A), blurRadius: 2, offset: Offset(0, 1)),
          BoxShadow(
              color: Color(0x0D0F172A), blurRadius: 16, offset: Offset(0, 6)),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              if (icon != null) ...[
                // 圖示包一層淡底方塊 —— 單純的線性圖示排成一列會很素，
                // 加了底色才看得出這是一組有層次的區塊而不是純文字清單。
                Container(
                  width: 30,
                  height: 30,
                  decoration: BoxDecoration(
                    color: AppColors.dimOf(accent),
                    borderRadius: BorderRadius.circular(9),
                  ),
                  child: Icon(icon, size: 17, color: accent),
                ),
                const SizedBox(width: 10),
              ],
              Expanded(
                child: Text(title,
                    style: const TextStyle(
                        fontSize: 15.5,
                        fontWeight: FontWeight.w800,
                        letterSpacing: .2,
                        color: AppColors.text)),
              ),
              if (trailing != null) trailing!,
            ],
          ),
          const SizedBox(height: 12),
          child,
        ],
      ),
    );
  }
}

/// 右上角的小字（「今天 2 / 5 完成」）。
class CardMeta extends StatelessWidget {
  const CardMeta(this.text, {super.key, this.onTap});

  final String text;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final t = Text(text,
        style: TextStyle(
            fontSize: 12.5,
            fontWeight: FontWeight.w600,
            color: onTap == null ? AppColors.textSecondary : AppColors.cyan));
    if (onTap == null) return t;
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(6),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 2),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          t,
          const Icon(Icons.chevron_right_rounded,
              size: 17, color: AppColors.cyan),
        ]),
      ),
    );
  }
}

/// 進度條。6px、圓角、主色填。
class ProgressBar extends StatelessWidget {
  const ProgressBar({
    super.key,
    required this.value,
    this.color = AppColors.cyan,
  });

  /// 0.0 ~ 1.0
  final double value;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 6,
      margin: const EdgeInsets.only(bottom: 14),
      decoration: BoxDecoration(
        color: AppColors.track,
        borderRadius: BorderRadius.circular(3),
      ),
      child: FractionallySizedBox(
        alignment: Alignment.centerLeft,
        widthFactor: value.clamp(0, 1),
        child: Container(
          decoration: BoxDecoration(
            color: color,
            borderRadius: BorderRadius.circular(3),
          ),
        ),
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────
// 待辦
// ─────────────────────────────────────────────────────────────

/// 急迫度。決定分組標題、顏色與排序。
///
/// 樣稿的核心洞見：**先告訴人「先做哪個」**，而不是把所有事平鋪開來
/// 讓他自己判斷。
enum Urgency {
  overdue(AppColors.red, '逾期 — 先做這個'),
  today(AppColors.orange, '今天要做'),
  later(AppColors.textMuted, '這週之後'),
  waiting(AppColors.textMuted, '在等別人');

  const Urgency(this.color, this.label);

  final Color color;
  final String label;
}

/// 分組標題。
class GroupHeader extends StatelessWidget {
  const GroupHeader(this.urgency, {super.key, this.count});

  final Urgency urgency;
  final int? count;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(2, 14, 2, 8),
      child: Row(children: [
        Container(
          width: 9,
          height: 9,
          decoration: BoxDecoration(
            color: urgency.color,
            shape: BoxShape.circle,
          ),
        ),
        const SizedBox(width: 7),
        Text(urgency.label,
            style: TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w800,
                color: urgency.color)),
        if (count != null) ...[
          const SizedBox(width: 6),
          Text('$count',
              style: TextStyle(
                  fontSize: 12.5,
                  fontWeight: FontWeight.w700,
                  color: urgency.color.withValues(alpha: .7))),
        ],
      ]),
    );
  }
}

/// 來源藥丸。標出這件事來自哪張單、哪個流程。
class SourcePill extends StatelessWidget {
  const SourcePill(this.text, {super.key, this.color = AppColors.cyan});

  final String text;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2.5),
      decoration: BoxDecoration(
        color: AppColors.dimOf(color),
        borderRadius: BorderRadius.circular(6),
      ),
      child: Text(text,
          style: TextStyle(
              fontSize: 11.5, fontWeight: FontWeight.w700, color: color)),
    );
  }
}

/// 狀態 chip。圓角藥丸、淡底、同色文字。
class StatusChip extends StatelessWidget {
  const StatusChip(this.text,
      {super.key, this.color = AppColors.textSecondary, this.icon});

  final String text;
  final Color color;
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    final bg = color == AppColors.textSecondary
        ? AppColors.track
        : AppColors.dimOf(color);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3.5),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Row(mainAxisSize: MainAxisSize.min, children: [
        if (icon != null) ...[
          Icon(icon, size: 13, color: color),
          const SizedBox(width: 4),
        ],
        Text(text,
            style: TextStyle(
                fontSize: 12, fontWeight: FontWeight.w800, color: color)),
      ]),
    );
  }
}

/// 人話說明框。
///
/// 樣稿裡最有價值的一塊：「確認食材」沒人看得懂，
/// 「對照試菜菜單清單，確認食材是否到齊」才知道要幹嘛。
class HowBox extends StatelessWidget {
  const HowBox(this.text, {super.key, this.emphasis});

  final String text;

  /// 需要加粗的那一段（通常是真正的動作）
  final String? emphasis;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(10, 7, 10, 7),
      decoration: BoxDecoration(
        color: AppColors.surfaceAlt,
        borderRadius: BorderRadius.circular(8),
      ),
      child: RichText(
        text: TextSpan(
          style: const TextStyle(
              fontSize: 13, height: 1.5, color: AppColors.textSecondary),
          children: [
            const TextSpan(text: '👉  '),
            if (emphasis != null)
              TextSpan(
                  text: emphasis,
                  style: const TextStyle(
                      fontWeight: FontWeight.w800, color: AppColors.text)),
            TextSpan(text: text),
          ],
        ),
      ),
    );
  }
}

/// 整排主要按鈕。
class ActionButton extends StatelessWidget {
  const ActionButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.color = AppColors.cyan,
    this.small = false,
    this.busy = false,
    this.icon,
  });

  final String label;
  final VoidCallback? onPressed;
  final Color color;
  final bool small;
  final bool busy;
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    final enabled = onPressed != null && !busy;
    return Opacity(
      opacity: enabled ? 1 : .5,
      child: DecoratedBox(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(11),
          boxShadow: enabled
              ? [
                  BoxShadow(
                      color: color.withValues(alpha: .28),
                      blurRadius: 12,
                      offset: const Offset(0, 4)),
                ]
              : null,
        ),
        child: Material(
        color: color,
        borderRadius: BorderRadius.circular(11),
        child: InkWell(
          borderRadius: BorderRadius.circular(11),
          onTap: enabled ? onPressed : null,
          child: SizedBox(
            width: double.infinity,
            height: small ? 40 : 48,
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                if (busy)
                  const SizedBox(
                      width: 16,
                      height: 16,
                      child: CircularProgressIndicator(
                          strokeWidth: 2, color: Colors.white))
                else if (icon != null)
                  Icon(icon, size: 18, color: Colors.white),
                if (busy || icon != null) const SizedBox(width: 7),
                Text(label,
                    style: TextStyle(
                        fontSize: small ? 14 : 15.5,
                        fontWeight: FontWeight.w800,
                        letterSpacing: .3,
                        color: Colors.white)),
              ],
            ),
          ),
        ),
        ),
      ),
    );
  }
}

/// 次要按鈕（白底外框）。
class GhostButton extends StatelessWidget {
  const GhostButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.color = AppColors.textSecondary,
    this.small = false,
    this.icon,
  });

  final String label;
  final VoidCallback? onPressed;
  final Color color;
  final bool small;
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.surface,
      borderRadius: BorderRadius.circular(9),
      child: InkWell(
        borderRadius: BorderRadius.circular(9),
        onTap: onPressed,
        child: Container(
          width: double.infinity,
          height: small ? 38 : 46,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(9),
            border: Border.all(color: AppColors.borderStrong),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              if (icon != null) ...[
                Icon(icon, size: 18, color: color),
                const SizedBox(width: 7),
              ],
              Text(label,
                  style: TextStyle(
                      fontSize: small ? 13.5 : 15,
                      fontWeight: FontWeight.w800,
                      color: color)),
            ],
          ),
        ),
      ),
    );
  }
}

/// 一件待辦。
///
/// 結構照樣稿：來源藥丸 ＋ 第幾步 → 標題 → 狀態 chip → 人話說明 → 動作按鈕。
/// 逾期的用紅框加淡紅漸層，不只靠一個紅字。
class TaskCard extends StatelessWidget {
  const TaskCard({
    super.key,
    required this.title,
    this.source,
    this.sourceColor = AppColors.cyan,
    this.step,
    this.chips = const [],
    this.how,
    this.howEmphasis,
    this.primary,
    this.secondary,
    this.hot = false,
    this.big = false,
    this.onTap,
  });

  final String title;
  final String? source;
  final Color sourceColor;

  /// 「第 4 步／共 9 步」
  final String? step;

  final List<Widget> chips;
  final String? how;
  final String? howEmphasis;

  final Widget? primary;
  final Widget? secondary;

  /// 逾期／急件
  final bool hot;

  /// 第一件事用大標題，讓人一眼知道先做哪個
  final bool big;

  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 9),
      decoration: BoxDecoration(
        color: AppColors.surface,
        gradient: hot
            ? const LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [Color(0xFFFFFFFF), Color(0xFFFFFAFA)])
            : null,
        borderRadius: BorderRadius.circular(12),
        border:
            Border.all(color: hot ? const Color(0xFFF5C6C6) : AppColors.border),
      ),
      clipBehavior: Clip.antiAlias,
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(13, 12, 13, 12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (source != null || step != null) ...[
                  Row(children: [
                    if (source != null) SourcePill(source!, color: sourceColor),
                    if (step != null) ...[
                      const SizedBox(width: 6),
                      Flexible(
                        child: Text(step!,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                                fontSize: 11.5,
                                fontWeight: FontWeight.w600,
                                color: AppColors.textMuted)),
                      ),
                    ],
                  ]),
                  const SizedBox(height: 6),
                ],
                Text(title,
                    style: TextStyle(
                        fontSize: big ? 19 : 16,
                        fontWeight: FontWeight.w800,
                        height: 1.3,
                        color: AppColors.text)),
                if (chips.isNotEmpty) ...[
                  const SizedBox(height: 8),
                  Wrap(spacing: 8, runSpacing: 6, children: chips),
                ],
                if (how != null) ...[
                  const SizedBox(height: 9),
                  HowBox(how!, emphasis: howEmphasis),
                ],
                if (primary != null || secondary != null) ...[
                  const SizedBox(height: 10),
                  if (secondary == null)
                    primary!
                  else
                    Row(children: [
                      Expanded(child: secondary!),
                      const SizedBox(width: 8),
                      Expanded(child: primary!),
                    ]),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// 「在等別人」的項目。灰、小、不佔版面 —— 它不是你的待辦。
class WaitingRow extends StatelessWidget {
  const WaitingRow({super.key, required this.title, required this.status});

  final String title;
  final String status;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6, horizontal: 2),
      child: Row(children: [
        Expanded(
          child: Text(title,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 13, color: AppColors.textMuted)),
        ),
        const SizedBox(width: 8),
        Text(status,
            style: const TextStyle(
                fontSize: 12.5,
                fontWeight: FontWeight.w600,
                color: AppColors.textMuted)),
      ]),
    );
  }
}

/// 「在等別人」區塊：虛線分隔 + 標題 + 項目。
class WaitingSection extends StatelessWidget {
  const WaitingSection({super.key, required this.children});

  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    if (children.isEmpty) return const SizedBox.shrink();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const SizedBox(height: 14),
        const _Dashed(),
        const SizedBox(height: 10),
        const Text('在等別人，不用你動作',
            style: TextStyle(
                fontSize: 12.5,
                fontWeight: FontWeight.w700,
                color: AppColors.textMuted)),
        const SizedBox(height: 4),
        ...children,
      ],
    );
  }
}

class _Dashed extends StatelessWidget {
  const _Dashed();

  @override
  Widget build(BuildContext context) => CustomPaint(
      size: const Size(double.infinity, 1), painter: _DashedPainter());
}

class _DashedPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final p = Paint()
      ..color = AppColors.border
      ..strokeWidth = 1;
    const dash = 4.0, gap = 4.0;
    for (var x = 0.0; x < size.width; x += dash + gap) {
      canvas.drawLine(Offset(x, 0), Offset(x + dash, 0), p);
    }
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

// ─────────────────────────────────────────────────────────────
// 頁面骨架
// ─────────────────────────────────────────────────────────────

/// 頁首。白底、標題 + 可選的頭像與右側動作。
class PageHeader extends StatelessWidget {
  const PageHeader({
    super.key,
    required this.title,
    this.subtitle,
    this.trailing,
    this.avatarOf,
  });

  final String title;
  final String? subtitle;
  final Widget? trailing;

  /// 有值就在左邊放一個取首字的頭像圓。純文字頁首太冷，
  /// 這是整頁唯一帶人味的地方。
  final String? avatarOf;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(16, 14, 12, 16),
      decoration: const BoxDecoration(
        color: AppColors.surface,
        border: Border(bottom: BorderSide(color: AppColors.border)),
      ),
      child: Row(children: [
        if (avatarOf != null && avatarOf!.isNotEmpty) ...[
          Container(
            width: 42,
            height: 42,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              gradient: const LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [AppColors.cyan, Color(0xFF0E7490)],
              ),
              boxShadow: [
                BoxShadow(
                    color: AppColors.cyan.withValues(alpha: .28),
                    blurRadius: 10,
                    offset: const Offset(0, 3)),
              ],
            ),
            child: Text(
              avatarOf!.characters.first,
              style: const TextStyle(
                  fontSize: 19,
                  fontWeight: FontWeight.w800,
                  color: Colors.white),
            ),
          ),
          const SizedBox(width: 12),
        ],
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(title,
                  style: const TextStyle(
                      fontSize: 19,
                      fontWeight: FontWeight.w800,
                      letterSpacing: .2,
                      color: AppColors.text)),
              if (subtitle != null) ...[
                const SizedBox(height: 3),
                Text(subtitle!,
                    style: const TextStyle(
                        fontSize: 13, color: AppColors.textSecondary)),
              ],
            ],
          ),
        ),
        if (trailing != null) trailing!,
      ]),
    );
  }
}

/// 打卡時間面板。兩個時間放在淡底上，比直接浮在白卡上有分量。
class StampPanel extends StatelessWidget {
  const StampPanel({
    super.key,
    required this.inAt,
    required this.outAt,
    this.shift,
  });

  final String? inAt;
  final String? outAt;

  /// 今天的班（「13:00 – 22:00」），讓人一眼比對有沒有遲到早退
  final String? shift;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 8),
      decoration: BoxDecoration(
        color: AppColors.surfaceAlt,
        borderRadius: BorderRadius.circular(14),
      ),
      child: Column(children: [
        Row(children: [
          Expanded(
              child: _Stamp(
                  label: '上班', time: inAt, color: AppColors.green)),
          Container(width: 1, height: 40, color: AppColors.border),
          Expanded(
              child: _Stamp(
                  label: '下班', time: outAt, color: AppColors.orange)),
        ]),
        if (shift != null) ...[
          const SizedBox(height: 12),
          Text('今日班表　$shift',
              style: const TextStyle(
                  fontSize: 12.5,
                  fontWeight: FontWeight.w600,
                  color: AppColors.textMuted)),
        ],
      ]),
    );
  }
}

class _Stamp extends StatelessWidget {
  const _Stamp({required this.label, required this.time, required this.color});

  final String label;
  final String? time;
  final Color color;

  @override
  Widget build(BuildContext context) {
    final has = time != null;
    return Column(children: [
      Row(mainAxisAlignment: MainAxisAlignment.center, children: [
        Container(
          width: 6,
          height: 6,
          decoration: BoxDecoration(
            color: has ? color : AppColors.textMuted.withValues(alpha: .5),
            shape: BoxShape.circle,
          ),
        ),
        const SizedBox(width: 5),
        Text(label,
            style: const TextStyle(
                fontSize: 12.5,
                fontWeight: FontWeight.w700,
                color: AppColors.textMuted)),
      ]),
      const SizedBox(height: 4),
      Text(time ?? '—',
          style: TextStyle(
              fontSize: 28,
              fontWeight: FontWeight.w800,
              height: 1.1,
              letterSpacing: .5,
              color: has ? AppColors.text : AppColors.textMuted)),
    ]);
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
      padding: const EdgeInsets.symmetric(vertical: 44, horizontal: 24),
      child: Column(children: [
        Icon(icon, size: 46, color: AppColors.textMuted),
        const SizedBox(height: 12),
        Text(title,
            textAlign: TextAlign.center,
            style: const TextStyle(
                fontSize: 15,
                fontWeight: FontWeight.w700,
                color: AppColors.textSecondary)),
        if (hint != null) ...[
          const SizedBox(height: 4),
          Text(hint!,
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 13, color: AppColors.textMuted)),
        ],
      ]),
    );
  }
}

/// 一般的「標籤 — 數值」列。
///
/// 刻意不用點線對齊：那是早期草稿的樣子，在手機上像收據。
/// 左標籤、右數值、中間留白就夠，行距給足反而更好讀。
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

  /// 數值前的狀態圓點；null 不顯示
  final Color? dot;
  final Color? valueColor;

  /// 重點列（合計、實發）
  final bool strong;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label,
              style: TextStyle(
                  fontSize: 14,
                  fontWeight: strong ? FontWeight.w800 : FontWeight.w400,
                  color: strong ? AppColors.text : AppColors.textSecondary)),
          const Spacer(),
          if (dot != null) ...[
            Container(
              width: 7,
              height: 7,
              margin: const EdgeInsets.only(top: 6, right: 6),
              decoration: BoxDecoration(color: dot, shape: BoxShape.circle),
            ),
          ],
          Flexible(
            child: Text(value,
                textAlign: TextAlign.right,
                style: TextStyle(
                    fontSize: strong ? 16 : 14,
                    fontWeight: strong ? FontWeight.w800 : FontWeight.w700,
                    color: valueColor ?? AppColors.text)),
          ),
        ],
      ),
    );
  }
}
