import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/auth/auth_provider.dart';
import '../../core/data/clock_api.dart';
import '../../core/location/location_service.dart';
import '../../core/theme/app_theme.dart';

final _todayProvider =
    FutureProvider.autoDispose<Map<String, dynamic>?>((ref) async {
  final api = ref.watch(apiProvider);
  if (api == null) return null;
  return api.todayAttendance();
});

/// 打卡頁。
///
/// 設計原則：整頁只有一個主動作。打開 App → 一眼看到該按什麼 → 按下去 → 結束。
/// 其餘資訊（狀態、模式、工時）只做輔助，不與主按鈕爭搶注意力。
///
/// **範圍判定由後端做。** 這裡只負責取得定位、送出、再把後端的判定原原本本
/// 講清楚（差幾公尺、哪幾家店、為什麼不過）。前端自己再算一套門檻，
/// 只會變成第二個真相來源，兩邊一旦不同步就會產生考勤爭議。
class ClockPage extends ConsumerStatefulWidget {
  const ClockPage({super.key});

  @override
  ConsumerState<ClockPage> createState() => _ClockPageState();
}

class _ClockPageState extends ConsumerState<ClockPage> {
  /// 送出中的閘門。不交給 setState —— 要在第一個 await 之前就擋掉連點，
  /// 等畫面重建才生效的旗標會漏掉第二次點擊，變成打兩次卡。
  bool _busy = false;

  ClockMode _mode = ClockMode.normal;

  @override
  Widget build(BuildContext context) {
    final me = ref.watch(meProvider);
    final today = ref.watch(_todayProvider);

    return Scaffold(
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: () async => ref.invalidate(_todayProvider),
          child: ListView(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.fromLTRB(Gap.lg, Gap.md, Gap.lg, Gap.xl),
            children: [
              _Header(name: me.value?['name'] as String?),
              const SizedBox(height: Gap.lg),
              _ModeSelector(
                mode: _mode,
                onChanged: _busy ? null : (m) => setState(() => _mode = m),
              ),
              const SizedBox(height: Gap.lg),
              today.when(
                loading: () => const _LoadingBlock(),
                error: (e, _) => _ErrorBlock(message: '$e'),
                data: (d) => _ClockBlock(
                  data: d,
                  busy: _busy,
                  onPunch: _punch,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  // ───────────────────────────────────────────────────────────
  // 送出
  // ───────────────────────────────────────────────────────────
  Future<void> _punch(ClockAction action) async {
    if (_busy) return;
    _busy = true;
    setState(() {});

    try {
      final api = ref.read(clockApiProvider);
      if (api == null) {
        await _alert('尚未登入', '請先用 LINE 登入後再打卡。');
        return;
      }

      // 外出模式後端免驗位置 —— 不必為了一個不會被用到的值讓使用者多等十幾秒
      LocationFix? fix;
      if (_mode == ClockMode.normal) {
        fix = await const LocationService().current();
        if (!fix.ok) {
          final go = await _confirmWithoutLocation(fix.error);
          if (!go) return;
        }
      }

      var outcome = await api.punch(
        action: action,
        mode: _mode,
        lat: fix?.lat,
        lng: fix?.lng,
        accuracy: fix?.accuracy,
      );

      // GPS 太差 → 問過本人才補送。後端會照打並標 gps_weak，時間一樣算數。
      if (outcome is ClockWeakGps) {
        final go = await _confirmWeakGps(outcome);
        if (!go) return;
        outcome = await api.punch(
          action: action,
          mode: _mode,
          lat: fix?.lat,
          lng: fix?.lng,
          accuracy: fix?.accuracy,
          forceWeakGps: true,
        );
      }

      await _handle(action, outcome);
    } finally {
      _busy = false;
      if (mounted) setState(() {});
    }
  }

  Future<void> _handle(ClockAction action, ClockOutcome outcome) async {
    final verb = action == ClockAction.clockIn ? '上班' : '下班';

    switch (outcome) {
      case ClockOk():
        // 戶外、吵雜、不看螢幕也知道成功了 —— 這是 LIFF 給不了的
        await HapticFeedback.heavyImpact();
        ref.invalidate(_todayProvider);
        final where = outcome.locationName;
        _toast(
          '$verb打卡成功${where == null || where == '未知' ? '' : ' · $where'}',
          AppColors.success,
          Icons.check_circle_rounded,
        );
        if (outcome.reminder != null) {
          await _alert('提醒', outcome.reminder!);
        }

      case ClockWeakGps():
        // 已在 _punch 問過一輪，再回到這裡代表補送後端仍拒絕
        await _alert('打卡未完成', outcome.message);

      case ClockOutOfRange():
        await _outOfRangeDialog(action, outcome);

      case ClockRejected():
        // 「今日已打過上班卡」這類 → 畫面可能是舊的，順手刷新讓它說實話
        ref.invalidate(_todayProvider);
        await _alert('打卡未完成', outcome.message);

      case ClockOffline():
        // 不偽裝成功、也不靜默失敗。離線佇列尚未實作，先讓使用者能直接重試。
        _toast(outcome.message, AppColors.danger, Icons.wifi_off_rounded,
            action: SnackBarAction(
              label: '重試',
              textColor: Colors.white,
              onPressed: () => _punch(action),
            ));
    }
  }

  // ───────────────────────────────────────────────────────────
  // 詢問與提示
  // ───────────────────────────────────────────────────────────

  /// 定位拿不到時仍允許送出（與 LIFF 行為一致）：門市若設了網路白名單，
  /// 後端會改用來源 IP 判定。但要先把「位置不會被記錄」講明白。
  Future<bool> _confirmWithoutLocation(LocationError? err) async {
    return _confirm(
      title: '無法取得位置',
      body: '${err?.message ?? '無法取得位置'}\n\n'
          '仍可送出：若你在門市網路下，系統會改用網路位置判定。\n'
          '打卡時間一樣會被記錄。',
      confirmLabel: '仍要打卡',
      icon: Icons.location_off_rounded,
      color: AppColors.warning,
    );
  }

  Future<bool> _confirmWeakGps(ClockWeakGps o) async {
    return _confirm(
      title: 'GPS 定位不穩定',
      body: [
        o.message,
        ...o.reasons,
        '',
        '仍要打卡的話，位置僅供參考，打卡時間會照樣記錄。',
      ].join('\n'),
      confirmLabel: '仍要打卡',
      icon: Icons.gps_off_rounded,
      color: AppColors.warning,
    );
  }

  /// 超出範圍：把後端逐店的判定理由全部攤開，不要只說「不在範圍內」。
  Future<void> _outOfRangeDialog(ClockAction action, ClockOutOfRange o) async {
    if (!mounted) return;
    final useOuting = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        icon: const Icon(Icons.wrong_location_rounded,
            size: 36, color: AppColors.danger),
        title: const Text('不在門市範圍內'),
        content: SingleChildScrollView(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(o.message,
                  style: const TextStyle(
                      fontSize: 16, color: AppColors.textSecondary)),
              if (o.reasons.isNotEmpty) ...[
                const SizedBox(height: Gap.md),
                for (final r in o.reasons)
                  Padding(
                    padding: const EdgeInsets.only(bottom: Gap.xs),
                    child: Text('· $r',
                        style: const TextStyle(
                            fontSize: 15, color: AppColors.text)),
                  ),
              ],
              if (o.authorizedStores.isNotEmpty) ...[
                const SizedBox(height: Gap.md),
                Text('你被授權的門市：${o.authorizedStores.join('、')}',
                    style: const TextStyle(
                        fontSize: 14, color: AppColors.textMuted)),
              ],
            ],
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('知道了'),
          ),
          FilledButton.icon(
            onPressed: () => Navigator.pop(ctx, true),
            icon: const Icon(Icons.flight_takeoff_rounded, size: 20),
            label: const Text('改用外出打卡'),
          ),
        ],
      ),
    );

    if (useOuting == true && mounted) {
      setState(() => _mode = ClockMode.outing);
      await _punch(action);
    }
  }

  Future<bool> _confirm({
    required String title,
    required String body,
    required String confirmLabel,
    required IconData icon,
    required Color color,
  }) async {
    if (!mounted) return false;
    final r = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        icon: Icon(icon, size: 36, color: color),
        title: Text(title),
        content: SingleChildScrollView(
          child: Text(body,
              style: const TextStyle(
                  fontSize: 16, color: AppColors.textSecondary)),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('取消'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: Text(confirmLabel),
          ),
        ],
      ),
    );
    return r ?? false;
  }

  Future<void> _alert(String title, String body) async {
    if (!mounted) return;
    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(title),
        content: SingleChildScrollView(
          child: Text(body,
              style: const TextStyle(
                  fontSize: 16, color: AppColors.textSecondary)),
        ),
        actions: [
          FilledButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('知道了'),
          ),
        ],
      ),
    );
  }

  void _toast(String text, Color color, IconData icon,
      {SnackBarAction? action}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(
        backgroundColor: color,
        duration: const Duration(seconds: 4),
        action: action,
        content: Row(children: [
          Icon(icon, color: Colors.white, size: 22),
          const SizedBox(width: Gap.sm),
          Expanded(
            child: Text(text,
                style: const TextStyle(fontSize: 16, color: Colors.white)),
          ),
        ]),
      ));
  }
}

// ─────────────────────────────────────────────────────────────
// 頁首：問候 + 日期。字級大、資訊少。
// ─────────────────────────────────────────────────────────────
class _Header extends StatelessWidget {
  const _Header({this.name});

  final String? name;

  @override
  Widget build(BuildContext context) {
    final now = DateTime.now();
    final h = now.hour;
    final greet = h < 11 ? '早安' : (h < 18 ? '午安' : '晚安');
    const week = ['一', '二', '三', '四', '五', '六', '日'];

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('$greet${name == null ? '' : '，$name'}',
            style: Theme.of(context).textTheme.headlineMedium),
        const SizedBox(height: Gap.xs),
        Text('${now.month} 月 ${now.day} 日（${week[now.weekday - 1]}）',
            style: Theme.of(context).textTheme.bodyMedium),
      ],
    );
  }
}

// ─────────────────────────────────────────────────────────────
// 打卡模式。只有兩種 —— 後端 VALID_MODES 就這兩種，不要自行增加。
// ─────────────────────────────────────────────────────────────
class _ModeSelector extends StatelessWidget {
  const _ModeSelector({required this.mode, required this.onChanged});

  final ClockMode mode;
  final ValueChanged<ClockMode>? onChanged;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SegmentedButton<ClockMode>(
          segments: const [
            ButtonSegment(
              value: ClockMode.normal,
              icon: Icon(Icons.store_rounded),
              label: Text('一般'),
            ),
            ButtonSegment(
              value: ClockMode.outing,
              icon: Icon(Icons.flight_takeoff_rounded),
              label: Text('外出'),
            ),
          ],
          selected: {mode},
          onSelectionChanged:
              onChanged == null ? null : (s) => onChanged!(s.first),
        ),
        const SizedBox(height: Gap.sm),
        Text(
          mode == ClockMode.normal
              ? '須在門市 GPS 範圍或門市網路內'
              : '免位置驗證，紀錄會標記為「外出」',
          style: const TextStyle(fontSize: 14, color: AppColors.textMuted),
        ),
      ],
    );
  }
}

// ─────────────────────────────────────────────────────────────
// 主區塊：一顆大按鈕 + 今日時間
// ─────────────────────────────────────────────────────────────
class _ClockBlock extends StatelessWidget {
  const _ClockBlock({
    required this.busy,
    required this.onPunch,
    this.data,
  });

  final Map<String, dynamic>? data;
  final bool busy;
  final Future<void> Function(ClockAction) onPunch;

  @override
  Widget build(BuildContext context) {
    final inAt = _hhmm(data?['clock_in'] as String?);
    final outAt = _hhmm(data?['clock_out'] as String?);

    // 還沒上班 → 上班卡；已上班未下班 → 下班卡；都打完 → 今日完成
    final phase = inAt == null
        ? _Phase.clockIn
        : (outAt == null ? _Phase.clockOut : _Phase.done);

    return Column(
      children: [
        _BigButton(
          phase: phase,
          busy: busy,
          onTap: () => onPunch(phase == _Phase.clockIn
              ? ClockAction.clockIn
              : ClockAction.clockOut),
        ),
        if (phase == _Phase.clockOut) ...[
          const SizedBox(height: Gap.sm),
          const Text('下班打卡後無法再修改，請確認真的要下班了再按',
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 13, color: AppColors.textMuted)),
        ],
        const SizedBox(height: Gap.xl),
        _TimeRow(inAt: inAt, outAt: outAt),
        if (data != null) ...[
          const SizedBox(height: Gap.md),
          _RecordNote(record: data!),
        ],
      ],
    );
  }

  /// 後端寫入的是 `HH:MM` 字串（Edge Function 的 timeStr），不是 ISO 時間戳。
  /// 舊紀錄若存成完整時間也能解析，兩種格式都接得住。
  static String? _hhmm(String? raw) {
    if (raw == null || raw.isEmpty) return null;
    if (RegExp(r'^\d{1,2}:\d{2}').hasMatch(raw)) {
      final p = raw.split(':');
      return '${p[0].padLeft(2, '0')}:${p[1].substring(0, 2)}';
    }
    final t = DateTime.tryParse(raw)?.toLocal();
    if (t == null) return raw;
    return '${t.hour.toString().padLeft(2, '0')}:'
        '${t.minute.toString().padLeft(2, '0')}';
  }
}

enum _Phase { clockIn, clockOut, done }

/// 全頁唯一的主動作。刻意做到 180dp 高 —— 戶外、趕時間、手濕都按得到。
class _BigButton extends StatelessWidget {
  const _BigButton({
    required this.phase,
    required this.busy,
    required this.onTap,
  });

  final _Phase phase;
  final bool busy;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final (label, icon, color) = switch (phase) {
      _Phase.clockIn => ('上班打卡', Icons.login_rounded, AppColors.primary),
      _Phase.clockOut => ('下班打卡', Icons.logout_rounded, AppColors.warning),
      _Phase.done => ('今日已完成', Icons.check_circle_rounded, AppColors.success),
    };
    final done = phase == _Phase.done;
    final enabled = !done && !busy;
    final fg = done ? AppColors.success : Colors.white;

    return Semantics(
      button: enabled,
      label: busy ? '打卡送出中' : label,
      child: Material(
        color: done ? AppColors.successSoft : color,
        borderRadius: BorderRadius.circular(24),
        child: InkWell(
          borderRadius: BorderRadius.circular(24),
          onTap: enabled ? onTap : null,
          child: SizedBox(
            height: 180,
            width: double.infinity,
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: busy
                  ? const [
                      SizedBox(
                        width: 44,
                        height: 44,
                        child: CircularProgressIndicator(
                            color: Colors.white, strokeWidth: 4),
                      ),
                      SizedBox(height: Gap.md),
                      Text('送出中…',
                          style: TextStyle(
                              fontSize: 20,
                              fontWeight: FontWeight.w700,
                              color: Colors.white)),
                    ]
                  : [
                      Icon(icon, size: 56, color: fg),
                      const SizedBox(height: Gap.md),
                      Text(label,
                          style: TextStyle(
                              fontSize: 24,
                              fontWeight: FontWeight.w700,
                              color: fg)),
                    ],
            ),
          ),
        ),
      ),
    );
  }
}

/// 今日上下班時間。顏色 + 圖示 + 文字三重表達，不單靠顏色。
class _TimeRow extends StatelessWidget {
  const _TimeRow({this.inAt, this.outAt});

  final String? inAt;
  final String? outAt;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Expanded(
            child: _TimeCard(
                label: '上班',
                time: inAt,
                icon: Icons.login_rounded,
                color: AppColors.primary)),
        const SizedBox(width: Gap.md),
        Expanded(
            child: _TimeCard(
                label: '下班',
                time: outAt,
                icon: Icons.logout_rounded,
                color: AppColors.warning)),
      ],
    );
  }
}

class _TimeCard extends StatelessWidget {
  const _TimeCard({
    required this.label,
    required this.time,
    required this.icon,
    required this.color,
  });

  final String label;
  final String? time;
  final IconData icon;
  final Color color;

  @override
  Widget build(BuildContext context) {
    final has = time != null;
    return Container(
      padding: const EdgeInsets.symmetric(vertical: Gap.lg, horizontal: Gap.md),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.border),
      ),
      child: Column(
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, size: 18, color: has ? color : AppColors.textMuted),
              const SizedBox(width: Gap.sm),
              Text(label,
                  style: const TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.w600,
                      color: AppColors.textSecondary)),
            ],
          ),
          const SizedBox(height: Gap.sm),
          Text(time ?? '未打卡',
              style: TextStyle(
                fontSize: has ? 28 : 18,
                fontWeight: FontWeight.w700,
                color: has ? AppColors.text : AppColors.textMuted,
                fontFeatures: const [FontFeature.tabularFigures()],
              )),
        ],
      ),
    );
  }
}

/// 今日紀錄的補充資訊：狀態、打卡模式、工時。
class _RecordNote extends StatelessWidget {
  const _RecordNote({required this.record});

  final Map<String, dynamic> record;

  @override
  Widget build(BuildContext context) {
    final bits = <String>[];

    final status = record['status'] as String?;
    if (status != null && status.isNotEmpty) bits.add(status);

    final outing = record['clock_in_mode'] == 'outing' ||
        record['clock_out_mode'] == 'outing';
    if (outing && !bits.contains('外出')) bits.add('外出');

    final hours = record['total_hours'];
    if (hours != null && '$hours' != '0') bits.add('工時 $hours 小時');

    if (bits.isEmpty) return const SizedBox.shrink();

    return Container(
      padding: const EdgeInsets.all(Gap.md),
      decoration: BoxDecoration(
        color: AppColors.surfaceAlt,
        borderRadius: BorderRadius.circular(14),
      ),
      child: Row(
        children: [
          const Icon(Icons.event_note_rounded,
              size: 20, color: AppColors.textSecondary),
          const SizedBox(width: Gap.sm),
          Expanded(
            child: Text('今日紀錄：${bits.join(' · ')}',
                style: const TextStyle(
                    fontSize: 15, color: AppColors.textSecondary)),
          ),
        ],
      ),
    );
  }
}

class _LoadingBlock extends StatelessWidget {
  const _LoadingBlock();

  @override
  Widget build(BuildContext context) {
    return const Padding(
      padding: EdgeInsets.symmetric(vertical: 72),
      child: Center(child: CircularProgressIndicator()),
    );
  }
}

class _ErrorBlock extends StatelessWidget {
  const _ErrorBlock({required this.message});

  final String message;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(Gap.lg),
      decoration: BoxDecoration(
        color: AppColors.dangerSoft,
        borderRadius: BorderRadius.circular(16),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Row(children: [
            Icon(Icons.error_outline_rounded, color: AppColors.danger),
            SizedBox(width: Gap.sm),
            Text('讀取失敗',
                style: TextStyle(
                    fontSize: 17,
                    fontWeight: FontWeight.w700,
                    color: AppColors.danger)),
          ]),
          const SizedBox(height: Gap.sm),
          Text(message,
              style:
                  const TextStyle(fontSize: 14, color: AppColors.textSecondary)),
        ],
      ),
    );
  }
}
