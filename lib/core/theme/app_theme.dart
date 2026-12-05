import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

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
  // 暖紙基調 + 單一墨綠強調色。
  //
  // 藍灰底是後台管理介面的味道；暖中性才有「有人設計過」的感覺。
  // 強調色只有一個，而且只用在真正要人注意的地方 —— 顏色一多就變雜訊。

  // ── 底層 ──
  static const bg = Color(0xFFFBFAF6);      // 暖紙白
  static const page = bg;
  static const surface = Color(0xFFFFFFFF);
  static const surfaceAlt = Color(0xFFF5F3ED);
  static const track = Color(0xFFEBE8E0);

  static const border = Color(0x1A17150F);  // 髮絲線
  static const borderStrong = Color(0x3317150F);

  // ── 文字 ──
  static const text = Color(0xFF17150F);
  static const textSecondary = Color(0xFF5D584C);
  static const textMuted = Color(0xFF96907F);
  static const textTertiary = Color(0xFF5D584C);

  // ── 唯一強調色：墨綠 ──
  static const accent = Color(0xFF2F6B52);
  static const brand = accent;
  static const primary = accent;
  static const cyan = accent;
  static const green = accent;

  // ── 狀態色：沉穩版，不用螢光 ──
  static const danger = Color(0xFFB3472F);   // 磚紅
  static const red = danger;
  static const warning = Color(0xFF8A6126);  // 赭黃
  static const orange = warning;
  static const amber = warning;
  static const yellow = warning;
  static const info = Color(0xFF3C5A80);     // 靛藍
  static const blue = info;
  static const purple = Color(0xFF5E4C7A);
  static const violet = purple;
  static const pink = Color(0xFF8A4A5C);
  static const success = accent;

  // ── 卡片漸層：每種用途一組，三階加柔光層才有空氣感 ──
  static const greenCard = [
    Color(0xFFF2F7EF), Color(0xFFDCE8DB), Color(0xFFCEDFCF),
  ];
  static const sandCard = [
    Color(0xFFFEF8EE), Color(0xFFF7E8CF), Color(0xFFF2DCBB),
  ];
  static const blueCard = [
    Color(0xFFF2F5FA), Color(0xFFE2E9F4), Color(0xFFD5DFEF),
  ];
  static const plainCard = [Color(0xFFFFFFFF), Color(0xFFF7F5EF)];

  // ── 淡底（chip / 圖示底）──
  static const accentDim = Color(0xFFE6F0EA);
  static const dangerDim = Color(0xFFF8E9E5);
  static const warningDim = Color(0xFFF7EEDF);
  static const infoDim = Color(0xFFE9EEF6);
  static const purpleDim = Color(0xFFEEEAF4);
  static const pinkDim = Color(0xFFF6EAEE);

  static const brandSoft = accentDim;
  static const primarySoft = accentDim;
  static const successSoft = accentDim;
  static const dangerSoft = dangerDim;
  static const warningSoft = warningDim;
  static const orangeSoft = warningDim;
  static const infoSoft = infoDim;
  static const purpleSoft = purpleDim;

  /// 取某個強調色對應的淡底
  static Color dimOf(Color c) {
    if (c == accent) return accentDim;
    if (c == danger) return dangerDim;
    if (c == warning) return warningDim;
    if (c == info) return infoDim;
    if (c == purple) return purpleDim;
    if (c == pink) return pinkDim;
    return track;
  }

  static Color tint(Color c, [double opacity = .12]) =>
      c.withValues(alpha: opacity);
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

/// 字級尺規。
///
/// 先前各頁各自抓數字（26/21/17/16/15/14/13.5/12.5/11.5 都有），
/// 結果整體看起來很雜。全部收斂成這七級，不在這裡的級距就是不該用。
///
/// 中文的視覺重量比西文重，同樣級距下更顯壅擠，所以行高一律放寬：
/// 內文 1.6、標題 1.25。
abstract final class T {
  static const display = 32.0; // 時鐘、單一重點數字
  static const h1 = 22.0;      // 頁面標題、問候語
  static const h2 = 28.0;      // 卡片上的大數字
  static const title = 16.0;   // 卡片／區塊標題
  static const body = 15.0;    // 內文
  static const small = 13.5;   // 數據列、次要說明
  static const caption = 12.0; // 註解
  static const label = 11.5;   // 等寬大寫小標籤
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
  // 中文字型直接指定 Noto Sans TC。不指定的話 Flutter 會用 Roboto，
  // 中文掉到系統 fallback —— 各機型長相不一，模擬器上尤其難看，
  // 而中文字型的品質基本上就決定了整個畫面的質感。
  final base = GoogleFonts.notoSansTcTextTheme(const TextTheme(
    headlineMedium: TextStyle(
        fontSize: T.h1,
        fontWeight: FontWeight.w700,
        height: 1.25,
        color: AppColors.text),
    titleLarge: TextStyle(
        fontSize: T.h1 - 2,
        fontWeight: FontWeight.w700,
        height: 1.25,
        color: AppColors.text),
    titleMedium: TextStyle(
        fontSize: T.title,
        fontWeight: FontWeight.w700,
        height: 1.3,
        color: AppColors.text),
    bodyLarge: TextStyle(fontSize: T.body, height: 1.6, color: AppColors.text),
    bodyMedium: TextStyle(
        fontSize: T.small, height: 1.6, color: AppColors.textSecondary),
    labelLarge: TextStyle(fontSize: T.body, fontWeight: FontWeight.w700),
  ));

  return ThemeData(
    useMaterial3: true,
    colorScheme: scheme,
    scaffoldBackgroundColor: AppColors.bg,
    textTheme: base,
    fontFamily: GoogleFonts.notoSansTc().fontFamily,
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
