import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../core/theme/app_theme.dart';


/// 「我的」底下那幾頁共用的外框。
///
/// 返回鍵、標題、下拉重新整理、左右留白都一樣 —— 各頁各寫一次，
/// 只會讓幾頁的返回鍵位置差兩個像素，使用者說不出哪裡怪但就是覺得亂。
class MeScaffold extends StatelessWidget {
  const MeScaffold({
    super.key,
    required this.title,
    required this.children,
    this.eyebrow,
    this.onRefresh,
    this.top,
  });

  final String title;
  final String? eyebrow;
  final List<Widget> children;
  final Future<void> Function()? onRefresh;

  /// 標題與內容之間的固定區塊（例如月份切換），不跟著捲動時也放這裡
  final Widget? top;

  @override
  Widget build(BuildContext context) {
    final list = ListView(
      padding: const EdgeInsets.only(bottom: 8),
      children: [
        SafeArea(
          bottom: false,
          child: Padding(
            padding: const EdgeInsets.only(left: 4),
            child: Row(children: [
              IconButton(
                icon: const Icon(Icons.arrow_back_rounded,
                    color: AppColors.text),
                onPressed: () =>
                    context.canPop() ? context.pop() : context.go('/more'),
              ),
              const Spacer(),
            ]),
          ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(18, 0, 18, 0),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            if (eyebrow != null)
              Text(eyebrow!,
                  style: const TextStyle(
                      fontSize: 13, color: AppColors.textMuted)),
            const SizedBox(height: 4),
            Text(title,
                style: const TextStyle(
                    fontSize: 30,
                    fontWeight: FontWeight.w700,
                    letterSpacing: -1,
                    color: AppColors.text)),
            const SizedBox(height: 18),
            if (top != null) ...[top!, const SizedBox(height: 14)],
            ...children,
          ]),
        ),
      ],
    );

    return Scaffold(
      backgroundColor: AppColors.bg,
      body: onRefresh == null
          ? list
          : RefreshIndicator(onRefresh: onRefresh!, child: list),
    );
  }
}

/// 月份切換列。出勤紀錄與班表都用得到。
class MonthBar extends StatelessWidget {
  const MonthBar({
    super.key,
    required this.label,
    required this.onPrev,
    required this.onNext,
  });

  final String label;
  final VoidCallback onPrev;
  final VoidCallback onNext;

  @override
  Widget build(BuildContext context) {
    return Row(children: [
      _Arrow(icon: Icons.chevron_left_rounded, onTap: onPrev),
      Expanded(
        child: Text(label,
            textAlign: TextAlign.center,
            style: const TextStyle(
                fontSize: 17,
                fontWeight: FontWeight.w700,
                color: AppColors.text)),
      ),
      _Arrow(icon: Icons.chevron_right_rounded, onTap: onNext),
    ]);
  }
}

class _Arrow extends StatelessWidget {
  const _Arrow({required this.icon, required this.onTap});

  final IconData icon;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.surface,
      shape: const CircleBorder(side: BorderSide(color: AppColors.border)),
      child: InkWell(
        customBorder: const CircleBorder(),
        onTap: onTap,
        child: SizedBox(
            width: 40,
            height: 40,
            child: Icon(icon, size: 22, color: AppColors.text)),
      ),
    );
  }
}
