import 'package:flutter/material.dart';

/// 照搬 ERP / LIFF 的深色風格，色票對齊 src/index.css 的 CSS 變數。
abstract final class AppColors {
  static const bg = Color(0xFF06091A);
  static const bgCard = Color(0xFF0E1428);
  static const bgHover = Color(0xFF162040);

  static const border = Color(0xFF1E2A4A);
  static const borderStrong = Color(0xFF2C3C66);

  static const text = Color(0xFFE8EDF8);
  static const textSecondary = Color(0xFF9AA8C4);
  static const textMuted = Color(0xFF6B7A9B);

  static const cyan = Color(0xFF22D3EE);
  static const blue = Color(0xFF60A5FA);
  static const purple = Color(0xFFA78BFA);
  static const green = Color(0xFF34D399);
  static const yellow = Color(0xFFFBBF24);
  static const orange = Color(0xFFFB923C);
  static const red = Color(0xFFF87171);
}

ThemeData buildAppTheme() {
  const scheme = ColorScheme.dark(
    primary: AppColors.cyan,
    secondary: AppColors.purple,
    surface: AppColors.bgCard,
    error: AppColors.red,
    onPrimary: Color(0xFF042029),
    onSurface: AppColors.text,
  );

  return ThemeData(
    useMaterial3: true,
    colorScheme: scheme,
    scaffoldBackgroundColor: AppColors.bg,
    fontFamily: 'Roboto',
    appBarTheme: const AppBarTheme(
      backgroundColor: AppColors.bg,
      foregroundColor: AppColors.text,
      elevation: 0,
      centerTitle: false,
    ),
    cardTheme: CardThemeData(
      color: AppColors.bgCard,
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: const BorderSide(color: AppColors.border),
      ),
      margin: EdgeInsets.zero,
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: AppColors.bgCard,
      hintStyle: const TextStyle(color: AppColors.textMuted),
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
        borderSide: const BorderSide(color: AppColors.cyan, width: 1.6),
      ),
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        minimumSize: const Size.fromHeight(50),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        textStyle: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
      ),
    ),
    navigationBarTheme: const NavigationBarThemeData(
      backgroundColor: AppColors.bgCard,
      indicatorColor: Color(0x3322D3EE),
      labelTextStyle: WidgetStatePropertyAll(
        TextStyle(fontSize: 12, color: AppColors.textSecondary),
      ),
    ),
    dividerTheme: const DividerThemeData(color: AppColors.border, space: 1),
  );
}
