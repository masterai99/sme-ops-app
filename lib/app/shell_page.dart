import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../core/theme/app_theme.dart';

/// 底部五分頁。照 `Downloads/威士威App首頁mockup.html` 的
/// 「打卡／首頁／＋申請／通知／我的」。
///
/// 中間的「＋申請」是凸起的主動作，不是一般分頁 —— 送單是這支 App 上
/// 第二常做的事（第一是打卡），值得一個固定、顯眼、到處都按得到的入口。
const _tabs = <({String path, IconData icon, String label, bool add})>[
  (path: '/clock', icon: Icons.radio_button_checked, label: '打卡', add: false),
  (path: '/home', icon: Icons.dashboard_rounded, label: '首頁', add: false),
  (path: '/requests', icon: Icons.add_rounded, label: '申請', add: true),
  (path: '/inbox', icon: Icons.notifications_rounded, label: '通知', add: false),
  (path: '/more', icon: Icons.menu_rounded, label: '我的', add: false),
];

class ShellPage extends StatelessWidget {
  const ShellPage({super.key, required this.child});

  final Widget child;

  int _indexOf(BuildContext context) {
    final loc = GoRouterState.of(context).matchedLocation;
    final i = _tabs.indexWhere((t) => loc.startsWith(t.path));
    return i < 0 ? 1 : i;
  }

  @override
  Widget build(BuildContext context) {
    final current = _indexOf(context);

    return Scaffold(
      body: child,
      bottomNavigationBar: Container(
        decoration: const BoxDecoration(
          color: AppColors.surface,
          border: Border(top: BorderSide(color: AppColors.border)),
        ),
        child: SafeArea(
          top: false,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(8, 8, 8, 6),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                for (var i = 0; i < _tabs.length; i++)
                  _tabs[i].add
                      ? _AddTab(
                          label: _tabs[i].label,
                          onTap: () => context.go(_tabs[i].path),
                        )
                      : Expanded(
                          child: _Tab(
                            icon: _tabs[i].icon,
                            label: _tabs[i].label,
                            selected: i == current,
                            onTap: () => context.go(_tabs[i].path),
                          ),
                        ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _Tab extends StatelessWidget {
  const _Tab({
    required this.icon,
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final color = selected ? AppColors.brand : AppColors.textMuted;
    return Semantics(
      selected: selected,
      button: true,
      child: InkWell(
        borderRadius: BorderRadius.circular(R.md),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 6),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, size: 24, color: color),
              const SizedBox(height: 3),
              Text(label,
                  style: TextStyle(
                    fontSize: 11.5,
                    fontWeight: selected ? FontWeight.w800 : FontWeight.w600,
                    color: color,
                  )),
            ],
          ),
        ),
      ),
    );
  }
}

/// 凸起的「＋申請」。
class _AddTab extends StatelessWidget {
  const _AddTab({required this.label, required this.onTap});

  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 10),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Material(
            color: Colors.transparent,
            child: InkWell(
              borderRadius: BorderRadius.circular(R.pill),
              onTap: onTap,
              child: Container(
                width: 54,
                height: 54,
                decoration: const BoxDecoration(
                  gradient: kBrandGradient,
                  shape: BoxShape.circle,
                  boxShadow: Shadows.sm,
                ),
                child: const Icon(Icons.add_rounded,
                    size: 30, color: Colors.white),
              ),
            ),
          ),
          const SizedBox(height: 3),
          Text(label,
              style: const TextStyle(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w800,
                  color: AppColors.brand)),
        ],
      ),
    );
  }
}
