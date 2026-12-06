import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../app/shell_page.dart';
import '../../core/auth/auth_provider.dart';
import '../../core/theme/app_theme.dart';
import '../../core/theme/kit.dart';
import 'me_scaffold.dart';

final _balancesProvider =
    FutureProvider.autoDispose<List<Map<String, dynamic>>>((ref) async {
  final api = ref.watch(apiProvider);
  return api == null ? const [] : api.myLeaveBalances();
});

final _annualProvider =
    FutureProvider.autoDispose<Map<String, dynamic>?>((ref) async {
  final api = ref.watch(apiProvider);
  return api?.annualEntitlement();
});

final _compProvider =
    FutureProvider.autoDispose<Map<String, dynamic>?>((ref) async {
  final api = ref.watch(apiProvider);
  return api?.compTimeBalance();
});

/// 假別代碼 → 中文。後端一律用英文代碼。
// 對齊 LIFF 的 LEAVE_CODE_MAP（leaveBalanceCalc.js）。
// 之前 key 寫成 family / funeral / injury，跟真代碼 family_care /
// bereavement / occupational 對不上，畫面會直接顯示英文代碼。
const _names = <String, String>{
  'annual': '特休',
  'sick': '病假',
  'personal': '事假',
  'official': '公假',
  'disaster': '天災',
  'maternity': '產假',
  'paternity': '陪產假',
  'parental': '育嬰假',
  'menstrual': '生理假',
  'marriage': '婚假',
  'bereavement': '喪假',
  'family_care': '家庭照顧假',
  'occupational': '公傷病假',
  'nursing': '哺乳時間',
  'prenatal': '產檢假',
  'comp': '補休',
};

/// 假期額度。
///
/// 特休的額度取 §38 那支 RPC（與網頁版、LIFF 同一個真相），
/// 其餘假別取 `leave_balances`；補休另外算，因為它是一筆一筆有到期日的。
class BalancesPage extends ConsumerWidget {
  const BalancesPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final rows = ref.watch(_balancesProvider);
    final ent = ref.watch(_annualProvider).value;
    final comp = ref.watch(_compProvider).value;

    return MeScaffold(
      title: '假期額度',
      eyebrow: '依到職日與年度週年期計算',
      onRefresh: () async {
        ref.invalidate(_balancesProvider);
        ref.invalidate(_annualProvider);
        ref.invalidate(_compProvider);
      },
      children: [
        rows.when(
          loading: () => const Padding(
              padding: EdgeInsets.symmetric(vertical: 60), child: Loading()),
          error: (e, _) => EmptyState(
              icon: Icons.cloud_off_rounded, title: '讀取失敗', hint: '$e'),
          data: (list) => _body(list, ent, comp),
        ),
      ],
    );
  }

  Widget _body(List<Map<String, dynamic>> list, Map<String, dynamic>? ent,
      Map<String, dynamic>? comp) {
    final annual =
        list.where((b) => '${b['leave_type']}' == 'annual').toList();
    final others =
        list.where((b) => '${b['leave_type']}' != 'annual').toList();

    final isPt = ent?['is_pt'] == true;
    final quota = _num(ent?[isPt ? 'pt_hours' : 'ft_days']);
    final used = annual.isEmpty ? 0 : _num(annual.first['used_days']);
    final hasAnnual = ent != null && ent['ok'] != false;
    final unit = isPt ? '小時' : '天';

    return Column(children: [
      if (hasAnnual)
        _AnnualCard(
          remain: quota - used,
          quota: quota,
          used: used,
          unit: unit,
          expiresAt: annual.isEmpty ? null : '${annual.first['expires_at']}',
          years: _num(ent['years_worked']),
        ),
      if (comp != null && comp['ok'] != false) _CompCard(comp: comp),
      if (others.isNotEmpty) ...[
        const SectionLabel('其他假別'),
        SoftCard(
          colors: AppColors.plainCard,
          framed: false,
          padding: const EdgeInsets.fromLTRB(18, 6, 18, 10),
          child: Column(children: [
            for (final b in others)
              InfoRow(
                _names['${b['leave_type']}'] ?? '${b['leave_type']}',
                '剩 ${_trim(_num(b['total_days']) - _num(b['used_days']))} 天'
                '　/　共 ${_trim(_num(b['total_days']))} 天',
              ),
          ]),
        ),
      ],
      if (!hasAnnual && others.isEmpty && comp == null)
        const EmptyState(
            icon: Icons.beach_access_rounded,
            title: '還沒有額度資料',
            hint: '到職滿半年後才會有特休'),
      const SizedBox(height: 6),
      const Text('實際可請天數以人資核定為準。',
          textAlign: TextAlign.center,
          style: TextStyle(fontSize: 12, color: AppColors.textMuted)),
      const SizedBox(height: kNavSpace),
    ]);
  }

  static num _num(dynamic v) => v is num ? v : (num.tryParse('${v ?? 0}') ?? 0);

  static String _trim(num v) =>
      v == v.roundToDouble() ? '${v.round()}' : v.toStringAsFixed(1);
}

class _AnnualCard extends StatelessWidget {
  const _AnnualCard({
    required this.remain,
    required this.quota,
    required this.used,
    required this.unit,
    required this.years,
    this.expiresAt,
  });

  final num remain;
  final num quota;
  final num used;
  final String unit;
  final num years;
  final String? expiresAt;

  @override
  Widget build(BuildContext context) {
    final pct = quota <= 0 ? 0.0 : (used / quota).clamp(0.0, 1.0).toDouble();
    return SoftCard(
      colors: AppColors.greenCard,
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Eyebrow('特休',
            detail: years > 0 ? '年資 ${BalancesPage._trim(years)} 年' : null,
            color: AppColors.accent),
        const SizedBox(height: 12),
        Row(
            crossAxisAlignment: CrossAxisAlignment.baseline,
            textBaseline: TextBaseline.alphabetic,
            children: [
              Text(BalancesPage._trim(remain),
                  style: const TextStyle(
                      fontSize: 42,
                      fontWeight: FontWeight.w700,
                      height: 1,
                      letterSpacing: -2,
                      color: AppColors.text)),
              const SizedBox(width: 6),
              Text(unit,
                  style: const TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.w600,
                      color: AppColors.textSecondary)),
              const SizedBox(width: 10),
              Text('可休',
                  style: TextStyle(
                      fontSize: 13, color: AppColors.textSecondary)),
            ]),
        const SizedBox(height: 16),
        ClipRRect(
          borderRadius: BorderRadius.circular(999),
          child: LinearProgressIndicator(
            value: pct,
            minHeight: 7,
            backgroundColor: Colors.white,
            valueColor: const AlwaysStoppedAnimation(AppColors.accent),
          ),
        ),
        const SizedBox(height: 10),
        Text(
          '共 ${BalancesPage._trim(quota)} $unit　·　已用 '
          '${BalancesPage._trim(used)} $unit'
          '${_expiry() ?? ''}',
          style: const TextStyle(fontSize: 12.5, color: AppColors.textSecondary),
        ),
      ]),
    );
  }

  String? _expiry() {
    final e = expiresAt;
    if (e == null || e.isEmpty || e == 'null') return null;
    return '　·　$e 到期';
  }
}

/// 補休。一筆一筆列出來，因為每一筆有自己的到期日。
class _CompCard extends StatelessWidget {
  const _CompCard({required this.comp});

  final Map<String, dynamic> comp;

  /// 只留月日。年份在這裡沒有資訊量，卻會把整列擠到折行。
  static String _md(dynamic v) {
    final s = '${v ?? ''}';
    return s.length >= 10 ? s.substring(5).replaceAll('-', '/') : s;
  }

  @override
  Widget build(BuildContext context) {
    final remain = BalancesPage._num(comp['total_remaining']);
    final reserved = BalancesPage._num(comp['total_reserved']);
    final ledgers = (comp['ledgers'] is List)
        ? (comp['ledgers'] as List).whereType<Map>().toList()
        : const <Map>[];

    // 30 天內到期的先講 —— 補休是會過期的，不提醒就等於默默沒收
    final soon = ledgers
        .where((l) => BalancesPage._num(l['days_to_expire']) <= 30)
        .toList();

    return SoftCard(
      colors: AppColors.plainCard,
      framed: false,
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        const Eyebrow('補休餘額'),
        const SizedBox(height: 12),
        Row(
            crossAxisAlignment: CrossAxisAlignment.baseline,
            textBaseline: TextBaseline.alphabetic,
            children: [
              Text(BalancesPage._trim(remain),
                  style: const TextStyle(
                      fontSize: 34,
                      fontWeight: FontWeight.w700,
                      height: 1,
                      letterSpacing: -1.5,
                      color: AppColors.text)),
              const SizedBox(width: 6),
              const Text('小時',
                  style: TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w600,
                      color: AppColors.textSecondary)),
              if (reserved > 0) ...[
                const SizedBox(width: 12),
                Text('已排定 ${BalancesPage._trim(reserved)} 小時',
                    style: const TextStyle(
                        fontSize: 12.5, color: AppColors.textMuted)),
              ],
            ]),
        if (soon.isNotEmpty) ...[
          const SizedBox(height: 14),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.fromLTRB(14, 11, 14, 11),
            decoration: BoxDecoration(
              color: AppColors.warningDim,
              borderRadius: BorderRadius.circular(14),
            ),
            child: Text(
              '有 ${soon.length} 筆 30 天內到期，共 '
              '${BalancesPage._trim(soon.fold<num>(0, (a, l) => a + BalancesPage._num(l['hours_remaining'])))} 小時',
              style: const TextStyle(
                  fontSize: 13, height: 1.5, color: AppColors.warning),
            ),
          ),
        ],
        if (ledgers.isNotEmpty) ...[
          const SizedBox(height: 10),
          for (final l in ledgers.take(8))
            InfoRow(
              '${_md(l['ot_date'])} 加班',
              '剩 ${BalancesPage._trim(BalancesPage._num(l['hours_remaining']))} 小時'
              '${l['expires_at'] == null ? '' : '　·　${_md(l['expires_at'])} 到期'}',
            ),
        ],
      ]),
    );
  }
}
