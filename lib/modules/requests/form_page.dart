import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/auth/auth_provider.dart';
import '../../core/theme/app_theme.dart';
import '../../core/theme/kit.dart';
import 'form_engine.dart';

/// 後端供應的選單（門市、職位、部門、可登記的員工）。
///
/// 依 RPC 名稱快取，同一張單上多個選單各取各的。
final _lookupProvider = FutureProvider.autoDispose
    .family<List<Map<String, dynamic>>, String>((ref, rpc) async {
  final api = ref.watch(apiProvider);
  if (api == null) return const [];
  return api.lookup(rpc);
});

/// 可選門市。加班、補打卡的門市欄位用。
final _storesProvider = FutureProvider.autoDispose<List<String>>((ref) async {
  final api = ref.watch(apiProvider);
  final me = ref.watch(meProvider).value;
  final id = (me?['id'] as num?)?.toInt();
  if (api == null || id == null) return const [];
  final rows = await api.clockStores(id);
  return rows
      .whereType<Map>()
      .map((s) => '${s['name'] ?? ''}')
      .where((n) => n.isNotEmpty)
      .toList();
});

/// 通用表單頁。
///
/// 欄位由 [FormDef] 決定，畫面只有這一份 —— 新增一種單是加一筆設定，
/// 不是寫一個新畫面。15 張單的版面本來就一樣，各寫一次只會讓使用者
/// 每張都要重新學。
class FormPage extends ConsumerStatefulWidget {
  const FormPage({super.key, required this.formId});

  final String formId;

  @override
  ConsumerState<FormPage> createState() => _FormPageState();
}

class _FormPageState extends ConsumerState<FormPage> {
  final _values = <String, dynamic>{};
  final _controllers = <String, TextEditingController>{};

  /// 送出閘門。要在第一個 await 之前就擋掉連點。
  bool _busy = false;
  String? _error;

  FormDef get _def => formDefs[widget.formId]!;

  @override
  void initState() {
    super.initState();
    // 預設值：日期給今天，單選給第一個選項
    final today = DateTime.now();
    final ymd = '${today.year}-${today.month.toString().padLeft(2, '0')}-'
        '${today.day.toString().padLeft(2, '0')}';
    for (final f in _def.fields) {
      switch (f.kind) {
        case FieldKind.date:
          _values[f.key] = ymd;
        case FieldKind.select:
          if (f.options.isNotEmpty) _values[f.key] = f.options.first.$1;
        case FieldKind.text || FieldKind.number:
          _controllers[f.key] = TextEditingController();
        default:
          break;
      }
    }
  }

  @override
  void dispose() {
    for (final c in _controllers.values) {
      c.dispose();
    }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final def = _def;
    final visible =
        def.fields.where((f) => f.showIf?.call(_values) ?? true).toList();

    return Scaffold(
      backgroundColor: AppColors.bg,
      body: SafeArea(
        bottom: false,
        child: Column(children: [
          _TopBar(title: def.title),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.fromLTRB(18, 8, 18, 28),
              children: [
                if (def.note != null) ...[
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.fromLTRB(14, 12, 14, 12),
                    decoration: BoxDecoration(
                      color: AppColors.dimOf(def.accent),
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: Text(def.note!,
                        style: TextStyle(
                            fontSize: 13, height: 1.6, color: def.accent)),
                  ),
                  const SizedBox(height: 16),
                ],
                SoftCard(
                  colors: AppColors.plainCard,
                  framed: false,
                  padding: const EdgeInsets.fromLTRB(18, 8, 18, 14),
                  child: Column(
                    children: [
                      for (final f in visible) _buildField(f),
                    ],
                  ),
                ),
                if (_error != null) ...[
                  const SizedBox(height: 4),
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.fromLTRB(14, 12, 14, 12),
                    decoration: BoxDecoration(
                      color: AppColors.dangerDim,
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: Row(children: [
                      const Icon(Icons.error_outline_rounded,
                          size: 18, color: AppColors.danger),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(_error!,
                            style: const TextStyle(
                                fontSize: 13.5,
                                height: 1.6,
                                color: AppColors.danger)),
                      ),
                    ]),
                  ),
                ],
                const SizedBox(height: 18),
                PillButton('送出申請',
                    expand: true,
                    busy: _busy,
                    onPressed: _busy ? null : _submit),
              ],
            ),
          ),
        ]),
      ),
    );
  }

  // ───────────────────────────────────────────────────────────
  Widget _buildField(Field f) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 10),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Text(f.label,
              style: const TextStyle(
                  fontSize: 13.5,
                  fontWeight: FontWeight.w700,
                  color: AppColors.textSecondary)),
          if (!f.required) ...[
            const SizedBox(width: 6),
            const Text('選填',
                style:
                    TextStyle(fontSize: 11.5, color: AppColors.textMuted)),
          ],
        ]),
        const SizedBox(height: 7),
        switch (f.kind) {
          FieldKind.date => _DateBox(
              value: '${_values[f.key] ?? ''}',
              onPick: (v) => setState(() => _values[f.key] = v),
            ),
          FieldKind.time => _TimeBox(
              value: _values[f.key] as String?,
              hint: f.hint,
              onPick: (v) => setState(() => _values[f.key] = v),
            ),
          FieldKind.select => _SelectBox(
              options: f.options,
              value: '${_values[f.key] ?? ''}',
              accent: _def.accent,
              onPick: (v) => setState(() => _values[f.key] = v),
            ),
          FieldKind.store => _StoreBox(
              value: _values[f.key] as String?,
              accent: _def.accent,
              onPick: (v) => setState(() => _values[f.key] = v),
            ),
          FieldKind.lookup => _LookupBox(
              lookup: f.lookup!,
              value: '${_values[f.key] ?? ''}',
              accent: _def.accent,
              onPick: (v) => setState(() => _values[f.key] = v),
            ),
          FieldKind.number => _Input(
              controller: _controllers[f.key]!,
              hint: f.hint,
              suffix: f.suffix,
              number: true,
            ),
          FieldKind.text => _Input(
              controller: _controllers[f.key]!,
              hint: f.hint,
              lines: 2,
            ),
        },
        if (f.hint != null && f.kind == FieldKind.select) ...[
          const SizedBox(height: 5),
          Text(f.hint!,
              style:
                  const TextStyle(fontSize: 12, color: AppColors.textMuted)),
        ],
      ]),
    );
  }

  Future<void> _submit() async {
    if (_busy) return;

    // 收集文字欄位
    for (final e in _controllers.entries) {
      _values[e.key] = e.value.text.trim();
    }

    // 必填檢查
    final visible =
        _def.fields.where((f) => f.showIf?.call(_values) ?? true);
    for (final f in visible) {
      if (!f.required) continue;
      final v = _values[f.key];
      if (v == null || '$v'.trim().isEmpty) {
        setState(() => _error = '請填寫「${f.label}」');
        return;
      }
    }

    // 各單據自己的規則
    final err = _def.validate?.call(_values);
    if (err != null) {
      setState(() => _error = err);
      return;
    }

    _busy = true;
    setState(() => _error = null);
    try {
      final api = ref.read(apiProvider);
      if (api == null) {
        setState(() => _error = '尚未登入');
        return;
      }

      // 只送有填的欄位：空字串進日期／數字欄位會在後端炸成型別錯誤，
      // 而選填沒填的本來就該是 null。
      final filled = <String, dynamic>{..._values, ..._def.fixed}
        ..removeWhere((_, v) => v == null || '$v'.trim().isEmpty);

      final args = _def.args?.call(filled) ?? {'p_payload': filled};
      final failure = await api.submitRequest(_def.rpc, args);
      if (failure != null) {
        setState(() => _error = failure);
        return;
      }

      await HapticFeedback.mediumImpact();
      if (!mounted) return;
      ScaffoldMessenger.of(context)
        ..hideCurrentSnackBar()
        ..showSnackBar(SnackBar(
          backgroundColor: AppColors.accent,
          content: Text('${_def.title}已送出，等待簽核',
              style: const TextStyle(color: Colors.white)),
        ));
      context.pop(true);
    } finally {
      _busy = false;
      if (mounted) setState(() {});
    }
  }
}

// ─────────────────────────────────────────────────────────────
// 欄位元件
// ─────────────────────────────────────────────────────────────

BoxDecoration _boxDeco() => BoxDecoration(
      color: AppColors.surface,
      borderRadius: BorderRadius.circular(12),
      border: Border.all(color: AppColors.border),
    );

class _DateBox extends StatelessWidget {
  const _DateBox({required this.value, required this.onPick});

  final String value;
  final ValueChanged<String> onPick;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      borderRadius: BorderRadius.circular(12),
      onTap: () async {
        final now = DateTime.now();
        final init = DateTime.tryParse(value) ?? now;
        final d = await showDatePicker(
          context: context,
          initialDate: init,
          firstDate: now.subtract(const Duration(days: 180)),
          lastDate: now.add(const Duration(days: 365)),
        );
        if (d != null) {
          onPick('${d.year}-${d.month.toString().padLeft(2, '0')}-'
              '${d.day.toString().padLeft(2, '0')}');
        }
      },
      child: Container(
        height: 50,
        padding: const EdgeInsets.symmetric(horizontal: 14),
        decoration: _boxDeco(),
        child: Row(children: [
          const Icon(Icons.calendar_today_outlined,
              size: 17, color: AppColors.textMuted),
          const SizedBox(width: 10),
          Text(value.isEmpty ? '選擇日期' : value,
              style: TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w600,
                  color: value.isEmpty
                      ? AppColors.textMuted
                      : AppColors.text)),
        ]),
      ),
    );
  }
}

class _TimeBox extends StatelessWidget {
  const _TimeBox({required this.value, required this.onPick, this.hint});

  final String? value;
  final String? hint;
  final ValueChanged<String> onPick;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      borderRadius: BorderRadius.circular(12),
      onTap: () async {
        final parts = (value ?? '').split(':');
        final t = await showTimePicker(
          context: context,
          initialTime: parts.length == 2
              ? TimeOfDay(
                  hour: int.tryParse(parts[0]) ?? 9,
                  minute: int.tryParse(parts[1]) ?? 0)
              : const TimeOfDay(hour: 9, minute: 0),
        );
        if (t != null) {
          onPick('${t.hour.toString().padLeft(2, '0')}:'
              '${t.minute.toString().padLeft(2, '0')}');
        }
      },
      child: Container(
        height: 50,
        padding: const EdgeInsets.symmetric(horizontal: 14),
        decoration: _boxDeco(),
        child: Row(children: [
          const Icon(Icons.schedule_outlined,
              size: 17, color: AppColors.textMuted),
          const SizedBox(width: 10),
          Text(value ?? (hint ?? '選擇時間'),
              style: TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w600,
                  color:
                      value == null ? AppColors.textMuted : AppColors.text)),
        ]),
      ),
    );
  }
}

class _SelectBox extends StatelessWidget {
  const _SelectBox({
    required this.options,
    required this.value,
    required this.onPick,
    required this.accent,
  });

  final List<(String, String)> options;
  final String value;
  final Color accent;
  final ValueChanged<String> onPick;

  @override
  Widget build(BuildContext context) {
    // 選項少就全部攤開，不用下拉 —— 少一次點擊
    if (options.length <= 4) {
      return Wrap(
        spacing: 8,
        runSpacing: 8,
        children: [
          for (final o in options)
            _Chip(
                label: o.$2,
                on: o.$1 == value,
                accent: accent,
                onTap: () => onPick(o.$1)),
        ],
      );
    }
    // 選項多就開選單 —— 系統原生下拉跟這套版面格格不入，
    // 而且在手機上那個小浮層很難點。
    final label =
        options.where((o) => o.$1 == value).map((o) => o.$2).firstOrNull;
    return InkWell(
      borderRadius: BorderRadius.circular(12),
      onTap: () async {
        final picked = await showModalBottomSheet<String>(
          context: context,
          backgroundColor: Colors.transparent,
          builder: (_) => _PickSheet(
              options: options, value: value, accent: accent),
        );
        if (picked != null) onPick(picked);
      },
      child: Container(
        height: 50,
        padding: const EdgeInsets.symmetric(horizontal: 14),
        decoration: _boxDeco(),
        child: Row(children: [
          Expanded(
            child: Text(label ?? '請選擇',
                style: TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w600,
                    color: label == null
                        ? AppColors.textMuted
                        : AppColors.text)),
          ),
          const Icon(Icons.expand_more_rounded,
              size: 20, color: AppColors.textMuted),
        ]),
      ),
    );
  }
}

class _PickSheet extends StatelessWidget {
  const _PickSheet({
    required this.options,
    required this.value,
    required this.accent,
  });

  final List<(String, String)> options;
  final String value;
  final Color accent;

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: Container(
        margin: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: AppColors.surface,
          borderRadius: BorderRadius.circular(22),
        ),
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          for (final o in options)
            InkWell(
              onTap: () => Navigator.pop(context, o.$1),
              child: Padding(
                padding:
                    const EdgeInsets.symmetric(horizontal: 20, vertical: 15),
                child: Row(children: [
                  Expanded(
                    child: Text(o.$2,
                        style: TextStyle(
                            fontSize: 16,
                            fontWeight: o.$1 == value
                                ? FontWeight.w700
                                : FontWeight.w500,
                            color: o.$1 == value
                                ? accent
                                : AppColors.textSecondary)),
                  ),
                  if (o.$1 == value)
                    Icon(Icons.check_rounded, size: 19, color: accent),
                ]),
              ),
            ),
        ]),
      ),
    );
  }
}

class _StoreBox extends ConsumerWidget {
  const _StoreBox({
    required this.value,
    required this.onPick,
    required this.accent,
  });

  final String? value;
  final Color accent;
  final ValueChanged<String> onPick;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final stores = ref.watch(_storesProvider).value ?? const [];
    if (stores.isEmpty) return const _Placeholder('載入門市中…');
    return _SelectBox(
      options: [for (final s in stores) (s, s)],
      value: value ?? stores.first,
      accent: accent,
      onPick: onPick,
    );
  }
}

class _LookupBox extends ConsumerWidget {
  const _LookupBox({
    required this.lookup,
    required this.value,
    required this.onPick,
    required this.accent,
  });

  final Lookup lookup;
  final String value;
  final Color accent;
  final ValueChanged<String> onPick;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final rows = ref.watch(_lookupProvider(lookup.rpc));
    return rows.when(
      loading: () => const _Placeholder('載入中…'),
      error: (_, __) => const _Placeholder('選項讀取失敗'),
      data: (list) {
        if (list.isEmpty) return const _Placeholder('沒有可選項目');
        final options = [
          for (final r in list)
            ('${r[lookup.valueKey] ?? ''}', '${r[lookup.labelKey] ?? ''}'),
        ].where((o) => o.$1.isNotEmpty).toList();
        return _SelectBox(
          options: options,
          value: value,
          accent: accent,
          onPick: onPick,
        );
      },
    );
  }
}

class _Placeholder extends StatelessWidget {
  const _Placeholder(this.text);

  final String text;

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 50,
      alignment: Alignment.centerLeft,
      padding: const EdgeInsets.symmetric(horizontal: 14),
      decoration: _boxDeco(),
      child: Text(text,
          style: const TextStyle(fontSize: 14, color: AppColors.textMuted)),
    );
  }
}

class _Chip extends StatelessWidget {
  const _Chip({
    required this.label,
    required this.on,
    required this.accent,
    required this.onTap,
  });

  final String label;
  final bool on;
  final Color accent;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: on ? AppColors.dimOf(accent) : AppColors.surface,
      borderRadius: BorderRadius.circular(999),
      child: InkWell(
        borderRadius: BorderRadius.circular(999),
        onTap: onTap,
        // 不要給 alignment：Container 一旦有 alignment 就會撐滿父層給的寬度，
        // 四顆選項會變成直向堆疊而不是並排。
        child: Container(
          padding:
              const EdgeInsets.symmetric(horizontal: 18, vertical: 11),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(999),
            border: Border.all(
                color: on ? accent : AppColors.border,
                width: on ? 1.5 : 1),
          ),
          child: Text(label,
              style: TextStyle(
                  fontSize: 14.5,
                  fontWeight: FontWeight.w700,
                  color: on ? accent : AppColors.textSecondary)),
        ),
      ),
    );
  }
}

class _Input extends StatelessWidget {
  const _Input({
    required this.controller,
    this.hint,
    this.suffix,
    this.lines = 1,
    this.number = false,
  });

  final TextEditingController controller;
  final String? hint;
  final String? suffix;
  final int lines;
  final bool number;

  @override
  Widget build(BuildContext context) {
    return TextField(
      controller: controller,
      maxLines: lines,
      keyboardType:
          number ? const TextInputType.numberWithOptions(decimal: true) : null,
      style: const TextStyle(fontSize: 15, color: AppColors.text),
      decoration: InputDecoration(
        hintText: hint,
        suffixText: suffix,
        filled: true,
        fillColor: AppColors.surface,
        contentPadding:
            const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: AppColors.border),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: AppColors.border),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: AppColors.accent, width: 1.6),
        ),
      ),
    );
  }
}

class _TopBar extends StatelessWidget {
  const _TopBar({required this.title});

  final String title;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(8, 6, 18, 6),
      child: Row(children: [
        IconButton(
          icon: const Icon(Icons.arrow_back_rounded, color: AppColors.text),
          onPressed: () => context.pop(),
        ),
        Expanded(
          child: Text(title,
              style: const TextStyle(
                  fontSize: 19,
                  fontWeight: FontWeight.w700,
                  color: AppColors.text)),
        ),
      ]),
    );
  }
}
