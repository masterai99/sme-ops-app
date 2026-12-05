import 'dart:ui';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../app/shell_page.dart';
import '../../core/auth/auth_provider.dart';
import '../../core/auth/biometric.dart';
import '../../core/theme/app_theme.dart';
import '../../core/theme/kit.dart';

final _payrollProvider =
    FutureProvider.autoDispose<List<Map<String, dynamic>>>((ref) async {
  final api = ref.watch(apiProvider);
  if (api == null) return const [];
  // 自己排一次。後端目前是 pay_period DESC，但「最新的在最上面」是這張
  // 清單的意義本身，不該靠呼叫端記得後端有沒有排。
  final rows = [...await api.myPayrollRecords()]
    ..sort((a, b) => '${b['pay_period']}'.compareTo('${a['pay_period']}'));
  return rows;
});

/// 薪資袋。
///
/// 進來先鎖著，通過裝置的生物辨識（或螢幕鎖）才顯示 —— 取代 LIFF 的
/// 4~6 位數字密碼：不用記、不會被旁邊的人看到、也沒有重設流程。
///
/// 離開頁面就重新上鎖，不保留解鎖狀態。薪資是會被肩窺的資料。
class SalaryPage extends ConsumerStatefulWidget {
  const SalaryPage({super.key});

  @override
  ConsumerState<SalaryPage> createState() => _SalaryPageState();
}

class _SalaryPageState extends ConsumerState<SalaryPage> {
  bool _unlocked = false;
  bool _busy = false;
  UnlockResult? _result;

  /// 這支手機根本沒有鎖可用 —— 要給一條路，不能把人關在門外。
  bool get _noLockOnDevice =>
      _result == UnlockResult.unavailable ||
      _result == UnlockResult.notEnrolled;

  Future<void> _unlock() async {
    if (_busy) return;
    _busy = true;
    setState(() => _result = null);
    try {
      final r = await const Biometric().unlock();
      if (!mounted) return;
      setState(() {
        _unlocked = r == UnlockResult.ok;
        _result = r;
      });
    } finally {
      _busy = false;
      if (mounted) setState(() {});
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.bg,
      body: SafeArea(
        bottom: false,
        child: Column(children: [
          _TopBar(
            title: '薪資袋',
            action: _unlocked
                ? IconButton(
                    tooltip: '重新上鎖',
                    icon: const Icon(Icons.lock_rounded,
                        size: 20, color: AppColors.textMuted),
                    onPressed: () => setState(() {
                      _unlocked = false;
                      _result = null;
                    }),
                  )
                : null,
          ),
          Expanded(child: _unlocked ? _list() : _locked()),
        ]),
      ),
    );
  }

  Widget _locked() {
    final msg = _result?.message;
    return ListView(
      padding: const EdgeInsets.fromLTRB(22, 40, 22, kNavSpace),
      children: [
        Center(
          child: Container(
            width: 92,
            height: 92,
            alignment: Alignment.center,
            decoration: const BoxDecoration(
                color: AppColors.accentDim, shape: BoxShape.circle),
            child: const Icon(Icons.fingerprint_rounded,
                size: 42, color: AppColors.accent),
          ),
        ),
        const SizedBox(height: 22),
        const Text('薪資資料需要驗證身分',
            textAlign: TextAlign.center,
            style: TextStyle(
                fontSize: 19,
                fontWeight: FontWeight.w700,
                color: AppColors.text)),
        const SizedBox(height: 7),
        const Text('用手機的指紋、臉部或螢幕鎖解鎖',
            textAlign: TextAlign.center,
            style: TextStyle(
                fontSize: 14.5, height: 1.6, color: AppColors.textSecondary)),
        if (msg != null) ...[
          const SizedBox(height: 22),
          Container(
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 14),
            decoration: BoxDecoration(
              color: AppColors.warningDim,
              borderRadius: BorderRadius.circular(16),
            ),
            child: Text(msg,
                style: const TextStyle(
                    fontSize: 13.5, height: 1.6, color: AppColors.warning)),
          ),
        ],
        const SizedBox(height: 26),
        PillButton(_busy ? '驗證中…' : '解鎖',
            expand: true,
            arrow: false,
            busy: _busy,
            onPressed: _busy ? null : _unlock),
        // 沒有螢幕鎖的手機，生物辨識永遠不會通過。不給出口等於這個人
        // 一輩子看不到自己的薪資 —— 而手機本身既然沒上鎖，這道門也擋不了誰。
        if (_noLockOnDevice) ...[
          const SizedBox(height: 12),
          PillButton('這支手機沒有螢幕鎖，仍要查看',
              expand: true,
              primary: false,
              arrow: false,
              onPressed: () => setState(() => _unlocked = true)),
          const SizedBox(height: 10),
          const Text('建議先到系統設定加上螢幕鎖，手機遺失時才保護得了。',
              textAlign: TextAlign.center,
              style: TextStyle(
                  fontSize: 12, height: 1.6, color: AppColors.textMuted)),
        ],
      ],
    );
  }

  Widget _list() {
    final records = ref.watch(_payrollProvider);
    return RefreshIndicator(
      onRefresh: () async => ref.refresh(_payrollProvider.future),
      child: records.when(
        loading: () => const Loading(),
        error: (e, _) => ListView(
          padding: const EdgeInsets.all(22),
          children: [
            const SizedBox(height: 60),
            EmptyState(
                icon: Icons.cloud_off_rounded, title: '讀取失敗', hint: '$e'),
          ],
        ),
        data: (rows) => rows.isEmpty
            ? ListView(
                padding: const EdgeInsets.all(22),
                children: const [
                  SizedBox(height: 60),
                  EmptyState(
                      icon: Icons.receipt_long_rounded,
                      title: '尚無薪資紀錄',
                      hint: '結算後會出現在這裡'),
                ],
              )
            : ListView.builder(
                padding: const EdgeInsets.fromLTRB(18, 4, 18, kNavSpace),
                itemCount: rows.length,
                itemBuilder: (_, i) =>
                    _PayslipCard(record: rows[i], expanded: i == 0),
              ),
      ),
    );
  }
}

class _PayslipCard extends StatefulWidget {
  const _PayslipCard({required this.record, this.expanded = false});

  final Map<String, dynamic> record;
  final bool expanded;

  @override
  State<_PayslipCard> createState() => _PayslipCardState();
}

class _PayslipCardState extends State<_PayslipCard> {
  late bool _open = widget.expanded;

  @override
  Widget build(BuildContext context) {
    final r = widget.record;
    final period = '${r['pay_period'] ?? ''}';
    final isFinal = r['is_final_settlement'] == true;

    return SoftCard(
      colors: AppColors.plainCard,
      framed: false,
      padding: const EdgeInsets.fromLTRB(18, 16, 16, 16),
      onTap: () => setState(() => _open = !_open),
      child: Column(children: [
        Row(children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(children: [
                  Text(period,
                      style: const TextStyle(
                          fontSize: 13.5,
                          fontWeight: FontWeight.w600,
                          color: AppColors.textMuted)),
                  if (isFinal) ...[
                    const SizedBox(width: 8),
                    const StatusChip('離職結算', color: AppColors.warning),
                  ],
                ]),
                const SizedBox(height: 6),
                Text(_money(r['net_salary']),
                    style: const TextStyle(
                      fontSize: 27,
                      fontWeight: FontWeight.w700,
                      height: 1,
                      letterSpacing: -1,
                      color: AppColors.text,
                      fontFeatures: [FontFeature.tabularFigures()],
                    )),
              ],
            ),
          ),
          Icon(_open ? Icons.expand_less_rounded : Icons.expand_more_rounded,
              color: AppColors.textMuted),
        ]),
        if (_open) ...[
          const SizedBox(height: 16),
          ..._breakdown(r),
        ],
      ]),
    );
  }

  /// 明細。
  ///
  /// **每一項加起來一定要等於合計。** 後端多了一個欄位（資遣費、法定扣款…）
  /// 而這裡沒列，就會變成「明細加不回實發」—— 員工第一個反應是薪水被偷扣。
  /// 所以除了逐項列出，最後再補一列差額：就算日後又加了新欄位，
  /// 這張單仍然對得起來，而且那列差額本身就是「這裡少列了東西」的警訊。
  List<Widget> _breakdown(Map<String, dynamic> r) {
    const earnings = <String, String>{
      'base_salary': '本薪',
      'overtime_pay': '加班費',
      'attendance_bonus_earned': '全勤獎金',
      'role_allowance': '職務加給',
      'meal_allowance': '伙食津貼',
      'transport_allowance': '交通津貼',
      'custom_allowances_total': '其他加給',
      'unused_leave_payout': '特休未休折現',
      'severance_amount': '資遣費',
      'notice_wage': '預告工資',
    };
    const deductions = <String, String>{
      'leave_deduction': '請假扣款',
      'late_deduction': '遲到扣款',
      'labor_ins_employee': '勞保自付',
      'health_ins_employee': '健保自付',
      'legal_deduction_total': '法定扣款',
    };

    final gross = _num(r['gross_salary']);
    final totalDed = _num(r['total_deductions']);
    var sumIn = 0.0;
    var sumOut = 0.0;
    for (final k in earnings.keys) {
      sumIn += _num(r[k]).toDouble();
    }
    for (final k in deductions.keys) {
      sumOut += _num(r[k]).toDouble();
    }

    final days = _num(r['unused_leave_days']);

    return [
      const Divider(height: 1, color: AppColors.border),
      const SizedBox(height: 12),
      for (final e in earnings.entries)
        _row(
          e.value,
          r[e.key],
          note: e.key == 'unused_leave_payout' && days > 0
              ? '${_trim(days)} 天'
              : null,
        ),
      _row('其他項目', gross - sumIn),
      const SizedBox(height: 6),
      _row('應發合計', gross, bold: true),
      const SizedBox(height: 14),
      for (final e in deductions.entries) _row(e.value, r[e.key], minus: true),
      _row('其他扣款', totalDed - sumOut, minus: true),
      const SizedBox(height: 6),
      _row('扣款合計', totalDed, minus: true, bold: true),
      const SizedBox(height: 12),
      const Divider(height: 1, color: AppColors.border),
      const SizedBox(height: 12),
      _row('實發薪資', r['net_salary'], bold: true, big: true),
    ];
  }

  /// 金額為 0 或空的項目不顯示 —— 一堆 0 會把真正有的項目淹掉。
  Widget _row(String label, dynamic value,
      {bool minus = false, bool bold = false, bool big = false, String? note}) {
    final n = _num(value);
    if (n == 0 && !bold) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Flexible(
            child: Text(note == null ? label : '$label　$note',
                style: TextStyle(
                  fontSize: big ? 16 : 14.5,
                  fontWeight: bold ? FontWeight.w700 : FontWeight.w500,
                  color: bold ? AppColors.text : AppColors.textSecondary,
                )),
          ),
          Text('${minus && n != 0 ? '−' : ''}${_money(value)}',
              style: TextStyle(
                fontSize: big ? 19 : 15,
                fontWeight: bold ? FontWeight.w700 : FontWeight.w600,
                color: minus && n != 0 ? AppColors.danger : AppColors.text,
                fontFeatures: const [FontFeature.tabularFigures()],
              )),
        ],
      ),
    );
  }

  static num _num(dynamic v) =>
      v is num ? v : (num.tryParse('${v ?? 0}') ?? 0);

  static String _trim(num v) =>
      v == v.roundToDouble() ? '${v.round()}' : v.toStringAsFixed(1);

  /// 千分位。不用 intl 的 NumberFormat 以免要處理 locale 初始化。
  static String _money(dynamic v) {
    final n = _num(v).round();
    final s = n.abs().toString();
    final b = StringBuffer();
    for (var i = 0; i < s.length; i++) {
      if (i > 0 && (s.length - i) % 3 == 0) b.write(',');
      b.write(s[i]);
    }
    return '${n < 0 ? '-' : ''}\$$b';
  }
}

class _TopBar extends StatelessWidget {
  const _TopBar({required this.title, this.action});

  final String title;
  final Widget? action;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(8, 6, 12, 6),
      child: Row(children: [
        IconButton(
          icon: const Icon(Icons.arrow_back_rounded, color: AppColors.text),
          onPressed: () =>
              context.canPop() ? context.pop() : context.go('/more'),
        ),
        Expanded(
          child: Text(title,
              style: const TextStyle(
                  fontSize: 19,
                  fontWeight: FontWeight.w700,
                  color: AppColors.text)),
        ),
        if (action != null) action!,
      ]),
    );
  }
}
