import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../core/theme/app_theme.dart';

/// 底部五分頁：打卡／首頁／＋申請／通知／我的。
///
/// 做成**浮起的黑色膠囊**而不是平貼的白色列 —— 那是整個設計裡最有辨識度的
/// 一塊，也讓內容區可以一路延伸到螢幕底部。
///
/// 代價是會蓋住內容，所以各頁的 ListView 底部要留 [kNavSpace] 的空白。
const _tabs = <({String path, IconData icon, String label, bool add})>[
  (path: '/clock', icon: Icons.fingerprint_outlined, label: '打卡', add: false),
  (path: '/home', icon: Icons.home_outlined, label: '首頁', add: false),
  (path: '/requests', icon: Icons.add_rounded, label: '申請', add: true),
  (
    path: '/inbox',
    icon: Icons.notifications_none_outlined,
    label: '通知',
    add: false
  ),
  (path: '/more', icon: Icons.person_outline, label: '我的', add: false),
];

/// 各頁內容底部要預留的空白，避免被浮動導覽蓋住。
const double kNavSpace = 132;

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
      backgroundColor: AppColors.bg,
      // 不用 bottomNavigationBar —— 導覽要浮在內容上方
      body: Stack(children: [
        child,
        Align(
          alignment: Alignment.bottomCenter,
          child: SafeArea(
            top: false,
            child: _NavBar(
              current: current,
              onTap: (i) => context.go(_tabs[i].path),
            ),
          ),
        ),
      ]),
    );
  }
}

class _NavBar extends StatelessWidget {
  const _NavBar({required this.current, required this.onTap});

  final int current;
  final ValueChanged<int> onTap;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 0, 16, 14),
      // 高度要容得下凸出來的 ＋ 鈕，不是只容得下膠囊。
      // Stack 預設是 Clip.hardEdge，超出框的部分會被切掉：
      // 原本 74 高，＋ 鈕 bottom:22、60 高 → 頂端落在 −8，
      // 於是圓形被削平一塊、連陰影一起不見。
      // 90 = 22（距底）+ 60（直徑）+ 8（留給陰影）。膠囊仍貼底，位置不變。
      child: SizedBox(
        height: 90,
        child: Stack(alignment: Alignment.bottomCenter, children: [
          Container(
            height: 62,
            decoration: BoxDecoration(
              color: AppColors.text,
              borderRadius: BorderRadius.circular(999),
              boxShadow: const [
                BoxShadow(
                    color: Color(0x3317150F),
                    blurRadius: 22,
                    offset: Offset(0, 8)),
              ],
            ),
            child: Row(children: [
              for (var i = 0; i < _tabs.length; i++)
                if (_tabs[i].add)
                  const SizedBox(width: 70)
                else
                  Expanded(
                    child: _Item(
                      icon: _tabs[i].icon,
                      label: _tabs[i].label,
                      on: i == current,
                      onTap: () => onTap(i),
                    ),
                  ),
            ]),
          ),
          // 中央凸起的「＋申請」。送單是這支 App 第二常做的事，值得固定入口。
          Positioned(
            bottom: 22,
            child: Material(
              color: Colors.transparent,
              child: InkWell(
                borderRadius: BorderRadius.circular(999),
                onTap: () => onTap(2),
                child: Container(
                  width: 60,
                  height: 60,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: AppColors.bg,
                    shape: BoxShape.circle,
                    border:
                        Border.all(color: AppColors.accent, width: 2.2),
                    boxShadow: const [
                      BoxShadow(
                          color: Color(0x2617150F),
                          blurRadius: 14,
                          offset: Offset(0, 5)),
                    ],
                  ),
                  child: const Icon(Icons.add_rounded,
                      size: 28, color: AppColors.accent),
                ),
              ),
            ),
          ),
        ]),
      ),
    );
  }
}

class _Item extends StatelessWidget {
  const _Item({
    required this.icon,
    required this.label,
    required this.on,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final bool on;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final c = on ? Colors.white : const Color(0xFF8C887C);
    return Semantics(
      selected: on,
      button: true,
      child: InkWell(
        borderRadius: BorderRadius.circular(999),
        onTap: onTap,
        child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
          Icon(icon, size: 21, color: c),
          const SizedBox(height: 3),
          Text(label,
              style: TextStyle(
                  fontSize: 10.5,
                  fontWeight: on ? FontWeight.w700 : FontWeight.w500,
                  color: c)),
        ]),
      ),
    );
  }
}
