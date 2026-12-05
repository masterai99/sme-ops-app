import 'package:flutter/material.dart';

import '../../core/theme/app_theme.dart';

/// 一種可送出的單據。
///
/// 欄位與送出方式寫成資料，表單畫面由同一支引擎長出來 ——
/// 新增一種單是加一筆設定，不是寫一個新畫面。同樣的版面做十幾遍，
/// 每一遍都有機會做得不一樣，使用者就得重新學一次。
class FormSpec {
  const FormSpec({
    required this.id,
    required this.title,
    required this.group,
    required this.icon,
    required this.accent,
    this.hint,
    this.permission,
    this.ready = false,
  });

  /// 對應後端的單據型別
  final String id;

  final String title;

  /// 分組標題
  final String group;

  final IconData icon;
  final Color accent;

  /// 一行說明，讓人不用點進去就知道這張單在做什麼
  final String? hint;

  /// 需要的權限碼；null 表示人人可送
  final String? permission;

  /// 表單畫面是否已完成
  final bool ready;
}

/// 單據目錄 —— **只有人資的單**。
///
/// 現行 LIFF 裡混了費用報銷、門市稽核、維修單、商品調撥、收款、線上預購，
/// 那些不是人資的東西（當初放在那裡是因為共用同一套簽核鏈），不搬進來。
/// CRM／POS／庫存／採購／銷售／財務報表同理，留在電腦版。
const formCatalog = <FormSpec>[
  // ── 出勤 ──
  FormSpec(
    id: 'leave',
    title: '請假',
    group: '出勤',
    icon: Icons.beach_access_rounded,
    accent: AppColors.blue,
    hint: '送出前先算額度，不夠會當場擋下',
    ready: true,
  ),
  FormSpec(
    id: 'overtime',
    title: '加班申請',
    group: '出勤',
    icon: Icons.more_time_rounded,
    accent: AppColors.orange,
    hint: '接近每月 46 小時上限時會提醒',
    ready: true,
  ),
  FormSpec(
    id: 'correction',
    title: '補打卡',
    group: '出勤',
    icon: Icons.fingerprint_rounded,
    accent: AppColors.cyan,
    hint: '忘記打卡、打錯時間',
    ready: true,
  ),
  FormSpec(
    id: 'early_leave',
    title: '提早下班登記',
    group: '出勤',
    icon: Icons.logout_rounded,
    accent: AppColors.yellow,
    hint: '店方安排提早下班，不計早退',
      ready: true,
  ),

  // ── 排班 ──
  FormSpec(
    id: 'off_request',
    title: '排休申請',
    group: '排班',
    icon: Icons.event_available_rounded,
    accent: AppColors.purple,
    hint: '下個月希望休哪幾天',
  ),
  FormSpec(
    id: 'shift_swap',
    title: '換班',
    group: '排班',
    icon: Icons.swap_horiz_rounded,
    accent: AppColors.purple,
    hint: '找同店同事互換',
  ),

  // ── 人事 ──
  FormSpec(
    id: 'resignation',
    title: '離職申請',
    group: '人事',
    icon: Icons.exit_to_app_rounded,
    accent: AppColors.red,
      ready: true,
  ),
  FormSpec(
    id: 'loa',
    title: '留職停薪',
    group: '人事',
    icon: Icons.pause_circle_outline_rounded,
    accent: AppColors.red,
      ready: true,
  ),
  FormSpec(
    id: 'transfer',
    title: '人事異動',
    group: '人事',
    icon: Icons.move_down_rounded,
    accent: AppColors.pink,
    permission: 'nav.hr',
      ready: true,
  ),
  FormSpec(
    id: 'headcount',
    title: '人力需求單',
    group: '人事',
    icon: Icons.group_add_rounded,
    accent: AppColors.pink,
    permission: 'nav.hr',
  ),
];
