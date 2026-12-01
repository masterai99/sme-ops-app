import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

/// 底部五分頁 —— 依「人資優先、低權限優先」調整，不照 5 月那版的 POS/CRM/WMS。
const _tabs = <({String path, IconData icon, String label})>[
  (path: '/clock', icon: Icons.access_time_rounded, label: '打卡'),
  (path: '/schedule', icon: Icons.calendar_month_rounded, label: '班表'),
  (path: '/requests', icon: Icons.description_outlined, label: '申請'),
  (path: '/approvals', icon: Icons.check_circle_outline_rounded, label: '簽核'),
  (path: '/more', icon: Icons.menu_rounded, label: '更多'),
];

class ShellPage extends StatelessWidget {
  const ShellPage({super.key, required this.child});

  final Widget child;

  int _indexOf(BuildContext context) {
    final loc = GoRouterState.of(context).matchedLocation;
    final i = _tabs.indexWhere((t) => loc.startsWith(t.path));
    return i < 0 ? 0 : i;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: child,
      bottomNavigationBar: NavigationBar(
        selectedIndex: _indexOf(context),
        onDestinationSelected: (i) => context.go(_tabs[i].path),
        destinations: [
          for (final t in _tabs)
            NavigationDestination(icon: Icon(t.icon), label: t.label),
        ],
      ),
    );
  }
}
