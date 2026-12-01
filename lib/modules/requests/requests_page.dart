import 'package:flutter/material.dart';

import '../../core/theme/app_theme.dart';

/// 申請 —— 尚未實作。
/// 後端已有對應 RPC（liff_list_leave_requests 等），待 UI 完成後接上。
class RequestsPage extends StatelessWidget {
  const RequestsPage({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('申請')),
      body: const Center(
        child: Padding(
          padding: EdgeInsets.all(32),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(Icons.construction_rounded, size: 40, color: AppColors.yellow),
              SizedBox(height: 14),
              Text('申請',
                  style: TextStyle(
                      fontSize: 17,
                      fontWeight: FontWeight.w600,
                      color: AppColors.text)),
              SizedBox(height: 8),
              Text('尚未實作。後端 RPC 已就緒：liff_list_leave_requests 等',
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
