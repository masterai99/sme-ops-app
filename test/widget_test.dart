import 'package:flutter_test/flutter_test.dart';

import 'package:sme_ops_mobile/core/theme/app_theme.dart';

void main() {
  test('主題色票載入正常', () {
    final theme = buildAppTheme();
    expect(theme.scaffoldBackgroundColor, AppColors.bg);
    expect(theme.colorScheme.primary, AppColors.cyan);
  });
}
