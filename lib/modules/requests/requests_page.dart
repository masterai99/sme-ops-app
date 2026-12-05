import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/auth/auth_provider.dart';
import '../../core/auth/permissions.dart';
import '../../core/theme/app_theme.dart';
import '../../core/theme/kit.dart';
import 'form_catalog.dart';

/// 「＋申請」—— 所有單據的單一入口。
///
/// LINE 上要記得打哪個指令（`/請假`、`/加班`、`/費用`…共約 40 個），
/// LIFF 上要知道該去哪一頁。這裡全部收在一處，而且依權限過濾：
/// 沒有那個權限的單根本不會出現，不會讓人填完才被擋。
///
/// 每張單的欄位定義在 [formCatalog]，表單畫面由同一支引擎長出來 ——
/// 新增一種單是加一筆設定，不是寫一個新畫面。
class RequestsPage extends ConsumerWidget {
  const RequestsPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final perms = ref.watch(permissionsProvider).value ?? Permissions.empty;

    final groups = <String, List<FormSpec>>{};
    for (final f in formCatalog) {
      if (f.permission != null && !perms.has(f.permission!)) continue;
      groups.putIfAbsent(f.group, () => []).add(f);
    }

    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            const PageHeader(
              title: '送出申請',
              subtitle: '只顯示你有權限送的單',
            ),
            Expanded(
              child: ListView(
                padding: const EdgeInsets.fromLTRB(14, 10, 14, 28),
                children: [
                  for (final e in groups.entries) ...[
                    _GroupLabel(e.key),
                    for (final f in e.value) _FormTile(spec: f),
                    const SizedBox(height: 10),
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _GroupLabel extends StatelessWidget {
  const _GroupLabel(this.text);

  final String text;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(4, 6, 4, 9),
      child: Text(text,
          style: const TextStyle(
              fontSize: 12.5,
              fontWeight: FontWeight.w800,
              color: AppColors.textMuted)),
    );
  }
}

/// 一張單的入口。左緣主色直條與首頁卡片同一套視覺語言。
class _FormTile extends StatelessWidget {
  const _FormTile({required this.spec});

  final FormSpec spec;

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 9),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: AppColors.border),
        boxShadow: const [
          BoxShadow(
              color: Color(0x0D0F172A), blurRadius: 10, offset: Offset(0, 2)),
        ],
      ),
      clipBehavior: Clip.antiAlias,
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: () => _open(context),
          child: IntrinsicHeight(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Container(width: 4, color: spec.accent),
                Expanded(
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(14, 13, 12, 13),
                    child: Row(children: [
                      Container(
                        width: 38,
                        height: 38,
                        decoration: BoxDecoration(
                          color: AppColors.tint(spec.accent, .12),
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: Icon(spec.icon, size: 20, color: spec.accent),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Text(spec.title,
                                style: const TextStyle(
                                    fontSize: 16,
                                    fontWeight: FontWeight.w700,
                                    color: AppColors.text)),
                            if (spec.hint != null) ...[
                              const SizedBox(height: 2),
                              Text(spec.hint!,
                                  style: const TextStyle(
                                      fontSize: 12.5,
                                      color: AppColors.textMuted)),
                            ],
                          ],
                        ),
                      ),
                      if (!spec.ready)
                        Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 7, vertical: 2),
                          decoration: BoxDecoration(
                            color: AppColors.surfaceAlt,
                            borderRadius: BorderRadius.circular(6),
                          ),
                          child: const Text('施工中',
                              style: TextStyle(
                                  fontSize: 10.5,
                                  fontWeight: FontWeight.w600,
                                  color: AppColors.textMuted)),
                        )
                      else
                        const Icon(Icons.chevron_right_rounded,
                            size: 20, color: AppColors.textMuted),
                    ]),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  void _open(BuildContext context) {
    if (spec.ready) return; // 之後導向表單引擎
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(
        content: Text('「${spec.title}」還沒搬進 App，目前請先用 LINE 操作'),
        duration: const Duration(seconds: 3),
      ));
  }
}
