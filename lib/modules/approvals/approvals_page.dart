import 'package:flutter/material.dart';

import '../../core/theme/app_theme.dart';

/// 簽核 —— 尚未實作。
/// 後端已有對應 RPC（liff_list_pending_approvals），待 UI 完成後接上。
class ApprovalsPage extends StatelessWidget {
  const ApprovalsPage({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('簽核')),
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(Gap.xl),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                padding: const EdgeInsets.all(Gap.lg),
                decoration: const BoxDecoration(
                    color: AppColors.warningSoft, shape: BoxShape.circle),
                child: const Icon(Icons.construction_rounded,
                    size: 36, color: AppColors.warning),
              ),
              const SizedBox(height: Gap.lg),
              Text('簽核',
                  style: Theme.of(context).textTheme.titleLarge),
              const SizedBox(height: Gap.sm),
              const Text('這個功能還在施工中',
                  style: TextStyle(fontSize: 16, color: AppColors.textSecondary)),
              const SizedBox(height: Gap.md),
              const Text('後端 RPC 已就緒：liff_list_pending_approvals',
                  textAlign: TextAlign.center,
                  style: TextStyle(fontSize: 13, color: AppColors.textMuted)),
            ],
          ),
        ),
      ),
    );
  }
}
