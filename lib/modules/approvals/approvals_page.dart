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
      body: const Center(
        child: Padding(
          padding: EdgeInsets.all(32),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(Icons.construction_rounded, size: 40, color: AppColors.yellow),
              SizedBox(height: 14),
              Text('簽核',
                  style: TextStyle(
                      fontSize: 17,
                      fontWeight: FontWeight.w600,
                      color: AppColors.text)),
              SizedBox(height: 8),
              Text('尚未實作。後端 RPC 已就緒：liff_list_pending_approvals',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                      color: AppColors.textSecondary, fontSize: 13, height: 1.5)),
            ],
          ),
        ),
      ),
    );
  }
}
