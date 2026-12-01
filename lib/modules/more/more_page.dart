import 'package:flutter/material.dart';

import '../../core/theme/app_theme.dart';

/// 更多 —— 尚未實作。
/// 後端已有對應 RPC（liff_get_my_payroll_records 等），待 UI 完成後接上。
class MorePage extends StatelessWidget {
  const MorePage({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('更多')),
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
              Text('更多',
                  style: Theme.of(context).textTheme.titleLarge),
              const SizedBox(height: Gap.sm),
              const Text('這個功能還在施工中',
                  style: TextStyle(fontSize: 16, color: AppColors.textSecondary)),
              const SizedBox(height: Gap.md),
              const Text('後端 RPC 已就緒：liff_get_my_payroll_records 等',
                  textAlign: TextAlign.center,
                  style: TextStyle(fontSize: 13, color: AppColors.textMuted)),
            ],
          ),
        ),
      ),
    );
  }
}
