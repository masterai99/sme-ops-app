import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/auth/auth_provider.dart';
import '../../core/auth/biometric.dart';
import '../../core/theme/app_theme.dart';

final _payrollProvider =
    FutureProvider.autoDispose<List<Map<String, dynamic>>>((ref) async {
  final api = ref.watch(apiProvider);
  if (api == null) return const [];
  return api.myPayrollRecords();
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
  String? _error;

  Future<void> _unlock() async {
    if (_busy) return;
    _busy = true;
    setState(() => _error = null);
    try {
      final r = await const Biometric().unlock();
      if (!mounted) return;
      setState(() {
        _unlocked = r == UnlockResult.ok;
        _error = r.message; // 取消時為 null，不跳紅字
      });
    } finally {
      _busy = false;
      if (mounted) setState(() {});
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('薪資袋'),
        actions: [
          if (_unlocked)
            IconButton(
              tooltip: '重新上鎖',
              icon: const Icon(Icons.lock_rounded),
              onPressed: () => setState(() => _unlocked = false),
            ),
        ],
      ),
      body: SafeArea(
        child: _unlocked ? _list() : _locked(),
      ),
    );
  }

  Widget _locked() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(Gap.xl),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              padding: const EdgeInsets.all(Gap.lg),
              decoration: const BoxDecoration(
                  color: AppColors.primarySoft, shape: BoxShape.circle),
              child: const Icon(Icons.fingerprint_rounded,
                  size: 44, color: AppColors.primary),
            ),
            const SizedBox(height: Gap.lg),
            const Text('薪資資料需要驗證身分',
                style: TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w700,
                    color: AppColors.text)),
            const SizedBox(height: Gap.xs),
            const Text('使用手機的指紋、臉部或螢幕鎖解鎖',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 15, color: AppColors.textSecondary)),
            if (_error != null) ...[
              const SizedBox(height: Gap.lg),
              Container(
                padding: const EdgeInsets.all(Gap.md),
                decoration: BoxDecoration(
                  color: AppColors.warningSoft,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Text(_error!,
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                        fontSize: 14, color: AppColors.warning, height: 1.5)),
              ),
            ],
            const SizedBox(height: Gap.xl),
            SizedBox(
              height: kTouchMin,
              width: double.infinity,
              child: FilledButton.icon(
                onPressed: _busy ? null : _unlock,
                icon: const Icon(Icons.lock_open_rounded, size: 20),
                label: Text(_busy ? '驗證中…' : '解鎖',
                    style: const TextStyle(
                        fontSize: 17, fontWeight: FontWeight.w700)),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _list() {
    final records = ref.watch(_payrollProvider);
    return RefreshIndicator(
      onRefresh: () async => ref.refresh(_payrollProvider.future),
      child: records.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => ListView(
          padding: const EdgeInsets.all(Gap.lg),
          children: [
            const SizedBox(height: 80),
            Text('讀取失敗\n$e',
                textAlign: TextAlign.center,
                style:
                    const TextStyle(fontSize: 15, color: AppColors.textSecondary)),
          ],
        ),
        data: (rows) => rows.isEmpty
            ? ListView(
                padding: const EdgeInsets.all(Gap.lg),
                children: const [
                  SizedBox(height: 100),
                  Icon(Icons.receipt_long_rounded,
                      size: 56, color: AppColors.textMuted),
                  SizedBox(height: Gap.md),
                  Center(
                    child: Text('尚無薪資紀錄',
                        style: TextStyle(
                            fontSize: 16, color: AppColors.textSecondary)),
                  ),
                ],
              )
            : ListView.builder(
                padding: const EdgeInsets.fromLTRB(
                    Gap.md, Gap.md, Gap.md, Gap.xl),
                itemCount: rows.length,
                itemBuilder: (_, i) => _PayslipCard(record: rows[i]),
              ),
      ),
    );
  }
}

class _PayslipCard extends StatefulWidget {
  const _PayslipCard({required this.record});

  final Map<String, dynamic> record;

  @override
  State<_PayslipCard> createState() => _PayslipCardState();
}

class _PayslipCardState extends State<_PayslipCard> {
  bool _open = false;

  @override
  Widget build(BuildContext context) {
    final r = widget.record;
    final period = '${r['pay_period'] ?? ''}';
    final net = _money(r['net_salary']);

    return Container(
      margin: const EdgeInsets.only(bottom: Gap.md),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.border),
      ),
      child: Column(
        children: [
          InkWell(
            borderRadius: BorderRadius.circular(16),
            onTap: () => setState(() => _open = !_open),
            child: Padding(
              padding: const EdgeInsets.all(Gap.md),
              child: Row(children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(period,
                          style: const TextStyle(
                              fontSize: 15, color: AppColors.textSecondary)),
                      const SizedBox(height: Gap.xs),
                      Text('實發 $net',
                          style: const TextStyle(
                            fontSize: 24,
                            fontWeight: FontWeight.w800,
                            color: AppColors.text,
                            fontFeatures: [FontFeature.tabularFigures()],
                          )),
                    ],
                  ),
                ),
                Icon(_open ? Icons.expand_less_rounded : Icons.expand_more_rounded,
                    color: AppColors.textMuted),
              ]),
            ),
          ),
          if (_open)
            Padding(
              padding: const EdgeInsets.fromLTRB(Gap.md, 0, Gap.md, Gap.md),
              child: Column(children: [
                const Divider(height: 1),
                const SizedBox(height: Gap.sm),
                _row('本薪', r['base_salary']),
                _row('加班費', r['overtime_pay']),
                _row('全勤獎金', r['attendance_bonus_earned']),
                _row('職務加給', r['role_allowance']),
                _row('伙食津貼', r['meal_allowance']),
                _row('交通津貼', r['transport_allowance']),
                _row('其他加給', r['custom_allowances_total']),
                _row('特休未休折現', r['unused_leave_payout']),
                const SizedBox(height: Gap.sm),
                _row('應發合計', r['gross_salary'], bold: true),
                const SizedBox(height: Gap.sm),
                _row('請假扣款', r['leave_deduction'], negative: true),
                _row('遲到扣款', r['late_deduction'], negative: true),
                _row('勞保自付', r['labor_ins_employee'], negative: true),
                _row('健保自付', r['health_ins_employee'], negative: true),
                _row('扣款合計', r['total_deductions'],
                    negative: true, bold: true),
                const SizedBox(height: Gap.sm),
                const Divider(height: 1),
                const SizedBox(height: Gap.sm),
                _row('實發薪資', r['net_salary'], bold: true, big: true),
              ]),
            ),
        ],
      ),
    );
  }

  /// 金額為 0 或空的項目不顯示 —— 一堆 0 會把真正有的項目淹掉。
  Widget _row(String label, dynamic value,
      {bool negative = false, bool bold = false, bool big = false}) {
    final n = _num(value);
    if (n == 0 && !bold) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 3),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label,
              style: TextStyle(
                fontSize: big ? 16 : 14.5,
                fontWeight: bold ? FontWeight.w700 : FontWeight.w400,
                color: bold ? AppColors.text : AppColors.textSecondary,
              )),
          Text('${negative && n != 0 ? '−' : ''}${_money(value)}',
              style: TextStyle(
                fontSize: big ? 18 : 15,
                fontWeight: bold ? FontWeight.w800 : FontWeight.w500,
                color: negative && n != 0 ? AppColors.danger : AppColors.text,
                fontFeatures: const [FontFeature.tabularFigures()],
              )),
        ],
      ),
    );
  }

  static num _num(dynamic v) =>
      v is num ? v : (num.tryParse('${v ?? 0}') ?? 0);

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
