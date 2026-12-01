import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/auth/auth_provider.dart';
import '../../core/auth/permissions.dart';
import '../../core/theme/app_theme.dart';

/// 一個功能入口。
///
/// [code] 為 null 代表人人可見（自己的資料）。其餘一律用 ERP 既有的
/// `nav.*` 或模組權限碼判定，不另立一套 —— 管理員在 ERP 調權限，
/// 這裡自動跟著變。
class _Entry {
  const _Entry(this.label, this.icon, {this.code, this.route, this.done = false});

  final String label;
  final IconData icon;
  final String? code;

  /// 已完成的入口要去哪裡
  final String? route;

  /// 畫面是否已完成。未完成的仍會顯示（代表你有這個權限），但標示清楚，
  /// 不假裝能用。
  final bool done;
}

class _Section {
  const _Section(this.title, this.entries);

  final String title;
  final List<_Entry> entries;
}

/// 功能總覽。
///
/// **不是每個角色一套畫面，而是一個畫面、權限驅動。** 一人多職
/// （店長兼稽核、主管兼業務）在角色制下會卡死，權限制自動疊加。
const _catalog = <_Section>[
  _Section('我的', [
    _Entry('薪資袋', Icons.payments_rounded, route: '/salary', done: true),
    _Entry('出勤紀錄', Icons.fact_check_rounded),
    _Entry('假期額度', Icons.beach_access_rounded),
    _Entry('我的簽核進度', Icons.timeline_rounded),
    _Entry('我的福利', Icons.card_giftcard_rounded),
    _Entry('待認領代班', Icons.swap_horiz_rounded),
    _Entry('我的績效', Icons.trending_up_rounded),
  ]),
  _Section('學習與文件', [
    _Entry('公司文件', Icons.folder_shared_rounded),
    _Entry('教育訓練', Icons.school_rounded),
  ]),
  _Section('門市', [
    _Entry('門市稽核', Icons.rule_rounded, code: 'store_audit.manage'),
    _Entry('門市報修', Icons.build_rounded, code: 'repair_order.manage'),
    _Entry('裝潢報價', Icons.architecture_rounded, code: 'renovation.manage'),
    _Entry('收款', Icons.receipt_long_rounded, code: 'collection.manage'),
    _Entry('線上預購', Icons.shopping_bag_rounded, code: 'preorder.manage'),
  ]),
  _Section('主管', [
    _Entry('團隊儀表板', Icons.dashboard_rounded, code: 'nav.dashboard'),
    _Entry('人事管理', Icons.groups_rounded, code: 'nav.hr'),
    _Entry('排班管理', Icons.calendar_month_rounded, code: 'nav.schedule.basic'),
    _Entry('薪資管理', Icons.account_balance_wallet_rounded,
        code: 'nav.salary.advanced'),
    _Entry('員工管理', Icons.badge_rounded, code: 'nav.org.employees'),
    _Entry('招募', Icons.person_search_rounded, code: 'nav.talent'),
    _Entry('工作流', Icons.account_tree_rounded, code: 'nav.process'),
    _Entry('跨部門工單', Icons.assignment_rounded, code: 'nav.project.work'),
  ]),
  _Section('營運', [
    _Entry('報表分析', Icons.insights_rounded, code: 'nav.analytics'),
    _Entry('CRM', Icons.contacts_rounded, code: 'nav.crm'),
    _Entry('庫存', Icons.inventory_2_rounded, code: 'nav.inventory'),
    _Entry('POS', Icons.point_of_sale_rounded, code: 'nav.pos'),
    _Entry('採購', Icons.local_shipping_rounded, code: 'nav.purchase'),
    _Entry('銷售', Icons.sell_rounded, code: 'nav.sales'),
  ]),
  _Section('系統', [
    _Entry('系統設定', Icons.settings_rounded, code: 'nav.system'),
  ]),
];

class MorePage extends ConsumerWidget {
  const MorePage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final perms = ref.watch(permissionsProvider);
    final me = ref.watch(meProvider).value;

    return Scaffold(
      body: SafeArea(
        child: perms.when(
          loading: () => const Center(child: CircularProgressIndicator()),
          // 權限讀不到就只顯示「我的」那區，不要整頁壞掉
          error: (_, __) => _Wall(
            perms: Permissions.empty,
            name: me?['name'] as String?,
            onSignOut: () => ref.read(authControllerProvider).signOut(),
          ),
          data: (p) => _Wall(
            perms: p,
            name: me?['name'] as String?,
            onSignOut: () => ref.read(authControllerProvider).signOut(),
          ),
        ),
      ),
    );
  }
}

class _Wall extends StatelessWidget {
  const _Wall({required this.perms, required this.onSignOut, this.name});

  final Permissions perms;
  final String? name;
  final VoidCallback onSignOut;

  @override
  Widget build(BuildContext context) {
    final sections = <_Section>[];
    for (final s in _catalog) {
      final visible =
          s.entries.where((e) => e.code == null || perms.has(e.code!)).toList();
      if (visible.isNotEmpty) sections.add(_Section(s.title, visible));
    }

    return ListView(
      padding: const EdgeInsets.fromLTRB(Gap.lg, Gap.md, Gap.lg, Gap.xl),
      children: [
        Text(name ?? '功能', style: Theme.of(context).textTheme.headlineMedium),
        const SizedBox(height: Gap.xs),
        Text(
          perms.complete
              ? '顯示的是你有權限的功能'
              : '權限清單不完整，部分功能可能未顯示',
          style: const TextStyle(fontSize: 14, color: AppColors.textMuted),
        ),
        const SizedBox(height: Gap.lg),
        for (final s in sections) ...[
          Padding(
            padding: const EdgeInsets.only(bottom: Gap.sm, top: Gap.xs),
            child: Text(s.title,
                style: const TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w700,
                    color: AppColors.textSecondary)),
          ),
          _Grid(entries: s.entries),
          const SizedBox(height: Gap.lg),
        ],
        const Divider(),
        const SizedBox(height: Gap.sm),
        SizedBox(
          height: kTouchMin,
          child: OutlinedButton.icon(
            style: OutlinedButton.styleFrom(
                foregroundColor: AppColors.danger,
                side: const BorderSide(color: AppColors.danger)),
            onPressed: onSignOut,
            icon: const Icon(Icons.logout_rounded, size: 20),
            label: const Text('登出',
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.w600)),
          ),
        ),
      ],
    );
  }
}

class _Grid extends StatelessWidget {
  const _Grid({required this.entries});

  final List<_Entry> entries;

  @override
  Widget build(BuildContext context) {
    return GridView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
        maxCrossAxisExtent: 180,
        mainAxisSpacing: Gap.sm,
        crossAxisSpacing: Gap.sm,
        childAspectRatio: 1.45,
      ),
      itemCount: entries.length,
      itemBuilder: (_, i) => _Tile(entry: entries[i]),
    );
  }
}

class _Tile extends StatelessWidget {
  const _Tile({required this.entry});

  final _Entry entry;

  @override
  Widget build(BuildContext context) {
    final done = entry.done;
    return Material(
      color: AppColors.surface,
      borderRadius: BorderRadius.circular(14),
      child: InkWell(
        borderRadius: BorderRadius.circular(14),
        onTap: () => _tap(context),
        child: Container(
          padding: const EdgeInsets.all(Gap.md),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: AppColors.border),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Icon(entry.icon,
                  size: 26,
                  color: done ? AppColors.primary : AppColors.textMuted),
              Row(children: [
                Expanded(
                  child: Text(entry.label,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w600,
                        color: done ? AppColors.text : AppColors.textSecondary,
                      )),
                ),
                if (!done)
                  const Padding(
                    padding: EdgeInsets.only(left: 4),
                    child: Icon(Icons.schedule_rounded,
                        size: 14, color: AppColors.textMuted),
                  ),
              ]),
            ],
          ),
        ),
      ),
    );
  }

  /// 未完成的入口不假裝能用，也不靜默 —— 直接說還沒做，並指出現在可以去哪裡。
  void _tap(BuildContext context) {
    if (entry.done && entry.route != null) {
      context.push(entry.route!);
      return;
    }
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(
        content: Text('「${entry.label}」還沒搬進 App，目前請先用 LINE 的 LIFF 操作'),
        duration: const Duration(seconds: 3),
      ));
  }
}
