import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:sme_ops_mobile/core/theme/app_theme.dart';

void main() {
  test('主題採亮色並套用語意色票', () {
    final theme = buildAppTheme();
    expect(theme.scaffoldBackgroundColor, AppColors.bg);
    expect(theme.colorScheme.primary, AppColors.primary);
    expect(theme.brightness, Brightness.light);
  });

  test('觸控目標高於 Material 建議的 48dp', () {
    expect(kTouchMin, greaterThanOrEqualTo(56));
  });
}
