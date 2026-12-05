import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../app/shell_page.dart';
import '../../core/auth/auth_provider.dart';
import '../../core/auth/permissions.dart';
import '../../core/theme/app_theme.dart';
import '../../core/theme/kit.dart';
import 'form_catalog.dart';

/// 「＋申請」—— 所有單據的單一入口。
///
/// LINE 上要記得打哪個指令，LIFF 上要知道該去哪一頁。這裡全部收在一處，
/// 而且依權限過濾：沒有那個權限的單根本不會出現，不會讓人填完才被擋。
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

    return ListView(
      padding: const EdgeInsets.only(bottom: kNavSpace),
      children: [
        const SafeArea(
          bottom: false,
          child: PageHeader(
            eyebrow: '只顯示你有權限送的單',
            title: '送出申請',
          ),
        ),
        const SizedBox(height: 8),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 18),
          child: Column(children: [
            for (final e in groups.entries) ...[
              SectionLabel(e.key),
              for (final f in e.value) _FormTile(spec: f),
            ],
          ]),
        ),
      ],
    );
  }
}

class _FormTile extends StatelessWidget {
  const _FormTile({required this.spec});

  final FormSpec spec;

  @override
  Widget build(BuildContext context) {
    return SoftCard(
      framed: false,
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.fromLTRB(16, 15, 14, 15),
      onTap: () => _open(context),
      child: Row(children: [
        Container(
          width: 46,
          height: 46,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: AppColors.dimOf(spec.accent),
            shape: BoxShape.circle,
          ),
          child: Icon(spec.icon, size: 21, color: spec.accent),
        ),
        const SizedBox(width: 14),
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
                const SizedBox(height: 3),
                Text(spec.hint!,
                    style: const TextStyle(
                        fontSize: 12.5,
                        height: 1.5,
                        color: AppColors.textMuted)),
              ],
            ],
          ),
        ),
        const SizedBox(width: 8),
        if (!spec.ready)
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
            decoration: BoxDecoration(
              color: AppColors.track,
              borderRadius: BorderRadius.circular(999),
            ),
            child: const Text('施工中',
                style: TextStyle(
                    fontSize: 10.5,
                    fontWeight: FontWeight.w700,
                    color: AppColors.textMuted)),
          )
        else
          const Icon(Icons.chevron_right_rounded,
              size: 20, color: AppColors.textMuted),
      ]),
    );
  }

  void _open(BuildContext context) {
    if (spec.ready) {
      context.push('/form/${spec.id}');
      return;
    }
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(
        content: Text('「${spec.title}」還沒搬進 App，目前請先用 LINE 操作'),
        duration: const Duration(seconds: 3),
      ));
  }
}
