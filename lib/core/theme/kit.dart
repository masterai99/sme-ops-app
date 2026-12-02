import 'dart:ui' show PointMode;

import 'package:flutter/material.dart';

import 'app_theme.dart';

/// 首頁卡牆的元件庫。
///
/// 忠實照 `Downloads/威士威App首頁mockup.html`，不自創。那份樣稿的招牌有三個：
///   1. 卡片標題是**等寬字、大寫、寬字距**，而且用該卡片的主色
///   2. 數據列是「標籤 ⋯⋯⋯⋯ 數值」，中間點線對齊，數值用等寬等寬數字
///   3. 每類卡片一個主色，重點數字放大成該色
/// 這三件事就是它看起來像有人設計過、而不是 Material 預設的原因。

/// 等寬字。各平台的系統等寬字名稱不同，用 fallback 串起來。
const kMono = <String>[
  'SF Mono',
  'Menlo',
  'Cascadia Code',
  'Roboto Mono',
  'monospace',
];

const _tabular = [FontFeature.tabularFigures()];

/// 權限層級。對應 mockup 的 data-level。
enum CardLevel {
  /// 人人可見（自己的資料）
  everyone(null),

  /// 主管
  manager('MANAGER'),

  /// 老闆 / 經營層
  owner('OWNER');

  const CardLevel(this.tag);

  /// 卡片右上角的標記；everyone 不顯示
  final String? tag;
}

/// 卡牆上的一張卡。
class InfoCard extends StatelessWidget {
  const InfoCard({
    super.key,
    required this.label,
    required this.accent,
    required this.child,
    this.icon,
    this.level = CardLevel.everyone,
    this.onTap,
  });

  /// 標題文字。會以大寫、寬字距、等寬字呈現。
  final String label;

  /// 這張卡的主色。每類一色。
  final Color accent;

  final IconData? icon;
  final CardLevel level;
  final Widget child;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 11),
      decoration: cardDecoration(),
      clipBehavior: Clip.antiAlias,
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _CardLabel(
                  label: label,
                  accent: accent,
                  icon: icon,
                  level: level,
                  hasArrow: onTap != null,
                ),
                const SizedBox(height: 11),
                child,
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _CardLabel extends StatelessWidget {
  const _CardLabel({
    required this.label,
    required this.accent,
    required this.level,
    required this.hasArrow,
    this.icon,
  });

  final String label;
  final Color accent;
  final IconData? icon;
  final CardLevel level;
  final bool hasArrow;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        if (icon != null) ...[
          Icon(icon, size: 15, color: accent),
          const SizedBox(width: 7),
        ],
        Flexible(
          child: Text(
            label.toUpperCase(),
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              // 樣稿是 9.5px；中文在那個級距讀不了，放到 11.5px
              fontSize: 11.5,
              fontWeight: FontWeight.w600,
              letterSpacing: 1.6, // .16em
              color: accent,
              fontFamilyFallback: kMono,
            ),
          ),
        ),
        const Spacer(),
        if (level.tag != null) _LevelTag(text: level.tag!, accent: accent),
        if (hasArrow) ...[
          const SizedBox(width: 6),
          Icon(Icons.chevron_right_rounded, size: 20, color: AppColors.textMuted),
        ],
      ],
    );
  }
}

class _LevelTag extends StatelessWidget {
  const _LevelTag({required this.text, required this.accent});

  final String text;
  final Color accent;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
      decoration: BoxDecoration(
        color: AppColors.tint(accent, .14),
        borderRadius: BorderRadius.circular(6),
      ),
      child: Text(text,
          style: TextStyle(
            fontSize: 10,
            letterSpacing: 1,
            fontWeight: FontWeight.w700,
            color: accent,
            fontFamilyFallback: kMono,
          )),
    );
  }
}

/// 「標籤 ⋯⋯⋯⋯ 數值」一列。樣稿的 .row + .lead-dots。
class TeleRow extends StatelessWidget {
  const TeleRow(this.label, this.value, {super.key, this.dot, this.valueColor});

  final String label;
  final String value;

  /// 數值前的狀態圓點顏色；null 不顯示
  final Color? dot;
  final Color? valueColor;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4.5),
      child: Row(
        children: [
          SizedBox(
            width: 92,
            child: Text(label,
                style: const TextStyle(
                    fontSize: 14, color: AppColors.textSecondary)),
          ),
          const Expanded(child: _LeaderDots()),
          if (dot != null) ...[
            StatusDot(color: dot!),
            const SizedBox(width: 6),
          ],
          Flexible(
            child: Text(value,
                textAlign: TextAlign.right,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w600,
                  color: valueColor ?? AppColors.text,
                  fontFeatures: _tabular,
                  fontFamilyFallback: kMono,
                )),
          ),
        ],
      ),
    );
  }
}

/// 點線。對齊標籤與數值，是樣稿最有辨識度的細節之一。
class _LeaderDots extends StatelessWidget {
  const _LeaderDots();

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 8),
      child: CustomPaint(
        size: const Size(double.infinity, 1),
        painter: _DotsPainter(),
      ),
    );
  }
}

class _DotsPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final p = Paint()
      ..color = AppColors.borderStrong
      ..strokeWidth = 1
      ..strokeCap = StrokeCap.round;
    const step = 4.0;
    for (var x = 0.0; x < size.width; x += step) {
      canvas.drawPoints(PointMode.points, [Offset(x, size.height)], p);
    }
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

/// 狀態圓點。永遠跟文字並用，不單靠顏色表達狀態。
class StatusDot extends StatelessWidget {
  const StatusDot({super.key, required this.color, this.size = 7});

  final Color color;
  final double size;

  @override
  Widget build(BuildContext context) => Container(
        width: size,
        height: size,
        decoration: BoxDecoration(color: color, shape: BoxShape.circle),
      );
}

/// 大數字 + 單位。樣稿的 .bignum，數字用卡片主色。
class BigNum extends StatelessWidget {
  const BigNum({
    super.key,
    required this.value,
    required this.unit,
    required this.accent,
  });

  final String value;
  final String unit;
  final Color accent;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.baseline,
      textBaseline: TextBaseline.alphabetic,
      children: [
        Text(value,
            style: TextStyle(
              fontSize: 34,
              fontWeight: FontWeight.w700,
              color: accent,
              height: 1.05,
              fontFeatures: _tabular,
              fontFamilyFallback: kMono,
            )),
        const SizedBox(width: 10),
        Flexible(
          child: Text(unit,
              style: const TextStyle(
                  fontSize: 13.5, color: AppColors.textSecondary)),
        ),
      ],
    );
  }
}

/// 卡片底部的補充說明。樣稿的 .subline。
class SubLine extends StatelessWidget {
  const SubLine(this.text, {super.key});

  final String text;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(top: 9),
        child: Text(text,
            style: const TextStyle(
                fontSize: 12.5,
                color: AppColors.textMuted,
                fontFamilyFallback: kMono)),
      );
}

/// 異常列。樣稿的 .alert —— 淡色底 + 左側色條。
class AlertRow extends StatelessWidget {
  const AlertRow({
    super.key,
    required this.title,
    required this.detail,
    this.accent = AppColors.red,
    this.onTap,
  });

  final String title;
  final String detail;
  final Color accent;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 7),
      child: Material(
        color: AppColors.tint(accent, .06),
        borderRadius: BorderRadius.circular(10),
        child: InkWell(
          borderRadius: BorderRadius.circular(10),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(11, 9, 11, 9),
            child: Row(children: [
              Container(
                width: 3,
                height: 30,
                decoration: BoxDecoration(
                  color: accent,
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(title,
                        style: const TextStyle(
                            fontSize: 14,
                            fontWeight: FontWeight.w700,
                            color: AppColors.text)),
                    Text(detail,
                        style: const TextStyle(
                            fontSize: 12.5, color: AppColors.textSecondary)),
                  ],
                ),
              ),
              if (onTap != null)
                const Icon(Icons.chevron_right_rounded,
                    size: 20, color: AppColors.textMuted),
            ]),
          ),
        ),
      ),
    );
  }
}
