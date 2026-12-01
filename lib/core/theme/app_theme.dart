import 'package:flutter/material.dart';

/// 設計取向：使用者多為門市員工與外籍移工，常在戶外、趕時間、未必熟悉智慧型手機。
///
///   亮色為主 —— 陽光下暗色介面幾乎無法閱讀（ERP 用暗色是因為在辦公室看螢幕）
///   字級放大 —— 非母語者辨識中文吃力，字大可降低成本
///   高對比   —— 狀態一律「顏色 + 圖示 + 文字」三重表達，不單靠顏色
///   大觸控   —— 最小 56dp，手濕或戴手套也按得到
abstract final class AppColors {
  // 底色：微暖的灰白，長時間看不刺眼，戶外仍清晰
  static const bg = Color(0xFFF6F7F9);
  static const surface = Color(0xFFFFFFFF);
  static const surfaceAlt = Color(0xFFEFF2F6);

  static const border = Color(0xFFDDE3EB);
  static const borderStrong = Color(0xFFC3CCD9);

  // 文字：主文字接近純黑確保對比，次要文字仍維持 4.5:1 以上
  static const text = Color(0xFF16202E);
  static const textSecondary = Color(0xFF53627A);
  static const textMuted = Color(0xFF8694AB);

  // 語意色：全部調深到可在白底上達成 4.5:1 對比
  static const primary = Color(0xFF0E7490);   // 上班、主要動作
  static const success = Color(0xFF15803D);   // 完成、已核准
  static const warning = Color(0xFFB45309);   // 下班、待處理
  static const danger = Color(0xFFB91C1C);    // 異常、駁回
  static const info = Color(0xFF1D4ED8);      // 資訊、連結
  static const purple = Color(0xFF6D28D9);    // 假別、特殊

  // 淡底：用於狀態標籤背景
  static const primarySoft = Color(0xFFE0F2F7);
  static const successSoft = Color(0xFFDCFCE7);
  static const warningSoft = Color(0xFFFEF3C7);
  static const dangerSoft = Color(0xFFFEE2E2);
  static const infoSoft = Color(0xFFDBEAFE);
}

/// 間距級距，避免各頁各自抓數字。
abstract final class Gap {
  static const xs = 4.0;
  static const sm = 8.0;
  static const md = 14.0;
  static const lg = 20.0;
  static const xl = 28.0;
}

/// 最小觸控高度 —— 高於 Material 建議的 48dp。
const double kTouchMin = 56;

ThemeData buildAppTheme() {
  const scheme = ColorScheme.light(
    primary: AppColors.primary,
    secondary: AppColors.purple,
    surface: AppColors.surface,
    error: AppColors.danger,
    onPrimary: Colors.white,
    onSurface: AppColors.text,
  );

  const base = TextTheme(
    // 比預設大一號：移工辨識中文較吃力
    headlineMedium: TextStyle(fontSize: 26, fontWeight: FontWeight.w700, color: AppColors.text),
    titleLarge: TextStyle(fontSize: 20, fontWeight: FontWeight.w700, color: AppColors.text),
    titleMedium: TextStyle(fontSize: 17, fontWeight: FontWeight.w600, color: AppColors.text),
    bodyLarge: TextStyle(fontSize: 17, height: 1.5, color: AppColors.text),
    bodyMedium: TextStyle(fontSize: 15, height: 1.5, color: AppColors.textSecondary),
    labelLarge: TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
  );

  return ThemeData(
    useMaterial3: true,
    colorScheme: scheme,
    scaffoldBackgroundColor: AppColors.bg,
    textTheme: base,
    appBarTheme: const AppBarTheme(
      backgroundColor: AppColors.bg,
      foregroundColor: AppColors.text,
      elevation: 0,
      scrolledUnderElevation: 0,
      centerTitle: false,
      titleTextStyle: TextStyle(
          fontSize: 22, fontWeight: FontWeight.w700, color: AppColors.text),
    ),
    cardTheme: CardThemeData(
      color: AppColors.surface,
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: const BorderSide(color: AppColors.border),
      ),
      margin: EdgeInsets.zero,
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: AppColors.surface,
      hintStyle: const TextStyle(color: AppColors.textMuted, fontSize: 16),
      labelStyle: const TextStyle(color: AppColors.textSecondary, fontSize: 16),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: AppColors.border),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: AppColors.border),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: AppColors.primary, width: 2),
      ),
      contentPadding:
          const EdgeInsets.symmetric(horizontal: 16, vertical: 18),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        minimumSize: const Size.fromHeight(kTouchMin),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        textStyle: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        minimumSize: const Size.fromHeight(kTouchMin),
        side: const BorderSide(color: AppColors.borderStrong),
        foregroundColor: AppColors.text,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        textStyle: const TextStyle(fontSize: 17, fontWeight: FontWeight.w600),
      ),
    ),
    navigationBarTheme: NavigationBarThemeData(
      backgroundColor: AppColors.surface,
      height: 68,
      indicatorColor: AppColors.primarySoft,
      surfaceTintColor: Colors.transparent,
      labelTextStyle: WidgetStateProperty.resolveWith(
        (s) => TextStyle(
          fontSize: 13,
          fontWeight: s.contains(WidgetState.selected)
              ? FontWeight.w700
              : FontWeight.w500,
          color: s.contains(WidgetState.selected)
              ? AppColors.primary
              : AppColors.textSecondary,
        ),
      ),
      iconTheme: WidgetStateProperty.resolveWith(
        (s) => IconThemeData(
          size: 26,
          color: s.contains(WidgetState.selected)
              ? AppColors.primary
              : AppColors.textSecondary,
        ),
      ),
    ),
    dividerTheme: const DividerThemeData(color: AppColors.border, space: 1),
    snackBarTheme: const SnackBarThemeData(
      behavior: SnackBarBehavior.floating,
      contentTextStyle: TextStyle(fontSize: 16),
    ),
  );
}
