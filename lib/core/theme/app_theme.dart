import 'package:flutter/material.dart';

/// 設計系統。
///
/// 色票、圓角、陰影取自八月的 `LIFF_UI改版_忠實樣稿.html` —— **照既有樣稿，
/// 不自創一套**。兩個產品擺在一起要像同一家公司做的。
///
/// 與樣稿刻意不同的只有兩件事，而且都是無障礙考量不是風格偏好：
///   字級放大 —— 樣稿是 webview 密集排版（11~13px），但 App 的使用者多為
///               門市員工與外籍移工，常在戶外、趕時間，非母語者辨識中文吃力
///   觸控 56dp —— 高於 Material 建議的 48dp，手濕或戴手套也按得到
///
/// 其餘一律跟著樣稿：半透明彩色淡底（而非實色）、15px 圓角、柔和雙層陰影、
/// 區塊標題用極重字重、主按鈕走漸層。這幾項就是「有設計過」與「沒有」的差別。
abstract final class AppColors {
  // ── 底層（mockup --bg / --bg2 / --bg3 / --line）──
  static const page = Color(0xFFEAEEF6);
  static const bg = Color(0xFFEAEEF6);
  static const surface = Color(0xFFFFFFFF);
  static const surfaceAlt = Color(0xFFF1F5FB);

  static const border = Color(0x170F172A);      // --line  rgba(15,23,42,.09)
  static const borderStrong = Color(0x290F172A); // --line-2 rgba(15,23,42,.16)

  // ── 文字（--t1 / --t2 / --t3）──
  static const text = Color(0xFF0F172A);
  static const textSecondary = Color(0xFF475569);
  static const textMuted = Color(0xFF94A3B8);

  // ── 卡片主色：每類卡片一色 ──
  static const cyan = Color(0xFF0891B2);
  static const purple = Color(0xFF7C3AED);
  static const blue = Color(0xFF2563EB);
  static const orange = Color(0xFFEA580C);
  static const green = Color(0xFF059669);
  static const red = Color(0xFFDC2626);
  static const yellow = Color(0xFFD97706);
  static const pink = Color(0xFFDB2777);

  /// 威士威品牌酒紅。mockup 的 --wine，保留給品牌相關之處。
  static const wine = Color(0xFFA8434A);

  // ── 語意別名：畫面用語意，不直接用顏色名 ──
  static const brand = cyan;
  static const primary = cyan;
  static const success = green;
  static const warning = yellow;
  static const danger = red;
  static const info = blue;
  static const violet = purple;
  static const amber = yellow;

  // ── 淡底：半透明疊色，不是實色 ──
  // mockup 用 color-mix(... 6~14%)，實色淡底疊在有色背景上會突兀。
  static Color tint(Color c, [double opacity = .12]) =>
      c.withValues(alpha: opacity);

  static const brandSoft = Color(0x1F0891B2);
  static const primarySoft = Color(0x1F0891B2);
  static const successSoft = Color(0x1F059669);
  static const warningSoft = Color(0x21D97706);
  static const dangerSoft = Color(0x14DC2626);
  static const infoSoft = Color(0x1C2563EB);
  static const purpleSoft = Color(0x1F7C3AED);
  static const orangeSoft = Color(0x1CEA580C);
  static const pinkSoft = Color(0x1CDB2777);
}

/// 陰影。樣稿的 --sm 與 --shadow。
abstract final class Shadows {
  /// 卡片用。兩層疊出柔邊，不是單一硬陰影。
  static const sm = <BoxShadow>[
    BoxShadow(color: Color(0x0D111827), blurRadius: 4, offset: Offset(0, 1)),
    BoxShadow(color: Color(0x0D111827), blurRadius: 12, offset: Offset(0, 3)),
  ];

  /// 浮起的元素（彈窗、重點卡）。
  static const lg = <BoxShadow>[
    BoxShadow(color: Color(0x14111827), blurRadius: 24, offset: Offset(0, 6)),
  ];
}

/// 圓角級距（樣稿 8 / 11 / 15 / 999）。
abstract final class R {
  static const sm = 8.0;
  static const md = 11.0;
  static const lg = 15.0;
  static const pill = 999.0;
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

/// 主要動作的漸層（樣稿 `linear-gradient(135deg, brand, …)`）。
const kBrandGradient = LinearGradient(
  begin: Alignment.topLeft,
  end: Alignment.bottomRight,
  colors: [AppColors.brand, AppColors.cyan],
);

/// 卡片的標準外觀。各頁直接用，不要各自拼 BoxDecoration。
BoxDecoration cardDecoration({Color? color, double radius = R.lg}) {
  return BoxDecoration(
    color: color ?? AppColors.surface,
    borderRadius: BorderRadius.circular(radius),
    border: Border.all(color: AppColors.border),
    boxShadow: Shadows.sm,
  );
}

ThemeData buildAppTheme() {
  const scheme = ColorScheme.light(
    primary: AppColors.primary,
    secondary: AppColors.violet,
    surface: AppColors.surface,
    error: AppColors.danger,
    onPrimary: Colors.white,
    onSurface: AppColors.text,
  );

  // 樣稿的區塊標題用 font-weight:820 —— Flutter 最接近的是 w800。
  const base = TextTheme(
    headlineMedium: TextStyle(
        fontSize: 26,
        fontWeight: FontWeight.w800,
        letterSpacing: -0.5,
        color: AppColors.text),
    titleLarge: TextStyle(
        fontSize: 20, fontWeight: FontWeight.w800, color: AppColors.text),
    titleMedium: TextStyle(
        fontSize: 17, fontWeight: FontWeight.w700, color: AppColors.text),
    bodyLarge: TextStyle(fontSize: 17, height: 1.5, color: AppColors.text),
    bodyMedium:
        TextStyle(fontSize: 15, height: 1.5, color: AppColors.textSecondary),
    labelLarge: TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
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
          fontSize: 21, fontWeight: FontWeight.w800, color: AppColors.text),
    ),
    cardTheme: CardThemeData(
      color: AppColors.surface,
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(R.lg),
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
        borderRadius: BorderRadius.circular(R.md),
        borderSide: const BorderSide(color: AppColors.border),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(R.md),
        borderSide: const BorderSide(color: AppColors.border),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(R.md),
        borderSide: const BorderSide(color: AppColors.brand, width: 2),
      ),
      contentPadding:
          const EdgeInsets.symmetric(horizontal: 16, vertical: 18),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        minimumSize: const Size.fromHeight(kTouchMin),
        shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(R.md)),
        textStyle: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        minimumSize: const Size.fromHeight(kTouchMin),
        side: const BorderSide(color: AppColors.borderStrong),
        foregroundColor: AppColors.text,
        shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(R.md)),
        textStyle: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700),
      ),
    ),
    navigationBarTheme: NavigationBarThemeData(
      backgroundColor: AppColors.surface,
      height: 68,
      indicatorColor: AppColors.brandSoft,
      surfaceTintColor: Colors.transparent,
      labelTextStyle: WidgetStateProperty.resolveWith(
        (s) => TextStyle(
          fontSize: 13,
          fontWeight: s.contains(WidgetState.selected)
              ? FontWeight.w800
              : FontWeight.w500,
          color: s.contains(WidgetState.selected)
              ? AppColors.brand
              : AppColors.textSecondary,
        ),
      ),
      iconTheme: WidgetStateProperty.resolveWith(
        (s) => IconThemeData(
          size: 26,
          color: s.contains(WidgetState.selected)
              ? AppColors.brand
              : AppColors.textSecondary,
        ),
      ),
    ),
    dialogTheme: DialogThemeData(
      backgroundColor: AppColors.surface,
      shape:
          RoundedRectangleBorder(borderRadius: BorderRadius.circular(R.lg)),
      titleTextStyle: const TextStyle(
          fontSize: 19, fontWeight: FontWeight.w800, color: AppColors.text),
    ),
    dividerTheme: const DividerThemeData(color: AppColors.border, space: 1),
    snackBarTheme: SnackBarThemeData(
      behavior: SnackBarBehavior.floating,
      shape:
          RoundedRectangleBorder(borderRadius: BorderRadius.circular(R.md)),
      contentTextStyle: const TextStyle(fontSize: 16),
    ),
  );
}

/// 滿版漸層主按鈕。樣稿的主要動作一律是漸層，不是純色。
class BrandButton extends StatelessWidget {
  const BrandButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.icon,
    this.busy = false,
    this.gradient = kBrandGradient,
  });

  final String label;
  final VoidCallback? onPressed;
  final IconData? icon;
  final bool busy;
  final Gradient gradient;

  @override
  Widget build(BuildContext context) {
    final enabled = onPressed != null && !busy;
    return Opacity(
      opacity: enabled ? 1 : .55,
      child: DecoratedBox(
        decoration: BoxDecoration(
          gradient: gradient,
          borderRadius: BorderRadius.circular(R.md),
          boxShadow: enabled ? Shadows.sm : null,
        ),
        child: Material(
          color: Colors.transparent,
          child: InkWell(
            borderRadius: BorderRadius.circular(R.md),
            onTap: enabled ? onPressed : null,
            child: SizedBox(
              height: kTouchMin,
              width: double.infinity,
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  if (busy)
                    const SizedBox(
                      width: 20,
                      height: 20,
                      child: CircularProgressIndicator(
                          strokeWidth: 2.4, color: Colors.white),
                    )
                  else if (icon != null)
                    Icon(icon, size: 22, color: Colors.white),
                  if (busy || icon != null) const SizedBox(width: Gap.sm),
                  Text(label,
                      style: const TextStyle(
                          fontSize: 17,
                          fontWeight: FontWeight.w800,
                          color: Colors.white)),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
