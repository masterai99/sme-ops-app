import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sme_ops_app/core/theme/app_theme.dart';
import 'package:sme_ops_app/core/theme/kit.dart';

/// 把畫面算成 PNG，放在 test/goldens/。
///
/// 為什麼要這個：登入後的畫面需要有效的 LINE 綁定才看得到，開發機上沒有。
/// 沒有這層就只能靠想像調版面，或每改一次就去找人要測試帳號。
///
/// 產生／更新：`flutter test --update-goldens test/screens_golden_test.dart`
/// 之後純跑 `flutter test` 會比對，版面被改壞會失敗。
///
/// 注意：這裡渲染的是「元件 + 假資料」，不連後端。它驗的是版面與樣式，
/// 不是資料正確性 —— 那是另外那些測試的事。
void main() {
  Widget frame(Widget child) => MaterialApp(
        debugShowCheckedModeBanner: false,
        theme: buildAppTheme(),
        home: Scaffold(
          backgroundColor: AppColors.bg,
          body: SafeArea(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(14),
              child: child,
            ),
          ),
        ),
      );

  /// 以一般手機的直向尺寸渲染（約 iPhone 14 / Pixel 7 的邏輯像素）。
  Future<void> phone(WidgetTester tester, Widget child) async {
    tester.view.physicalSize = const Size(1170, 2532);
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(frame(child));
    await tester.pumpAndSettle();
  }

  testWidgets('首頁卡牆', (tester) async {
    await phone(
      tester,
      Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('早安，陳怡君',
              style: TextStyle(
                  fontSize: 26,
                  fontWeight: FontWeight.w800,
                  letterSpacing: -0.5,
                  color: AppColors.text)),
          const SizedBox(height: 2),
          const Text('12 月 2 日（三）',
              style: TextStyle(
                  fontSize: 13.5,
                  color: AppColors.textMuted,
                  fontFamilyFallback: kMono)),
          const SizedBox(height: Gap.md),

          InfoCard(
            label: '打卡',
            icon: Icons.radio_button_checked,
            accent: AppColors.cyan,
            onTap: () {},
            child: const Column(children: [
              TeleRow('上班', '08:41', dot: AppColors.green),
              TeleRow('下班', '尚未打卡', valueColor: AppColors.textMuted),
              TeleRow('狀態', '正常', dot: AppColors.green),
            ]),
          ),

          InfoCard(
            label: '今日班表',
            icon: Icons.calendar_month_rounded,
            accent: AppColors.purple,
            onTap: () {},
            child: const Column(children: [
              TeleRow('今天', '中山店 13:00–22:00'),
              TeleRow('明天', '休', valueColor: AppColors.textMuted),
              TeleRow('本週工時', '32.5 h'),
            ]),
          ),

          InfoCard(
            label: '我的申請進度',
            icon: Icons.inventory_2_outlined,
            accent: AppColors.blue,
            onTap: () {},
            child: const Column(children: [
              TeleRow('加班 #1513', '簽核中 2/4', dot: AppColors.yellow),
              TeleRow('請假 #0921', '已核准', dot: AppColors.green),
            ]),
          ),

          InfoCard(
            label: '待我簽核',
            icon: Icons.edit_note_rounded,
            accent: AppColors.orange,
            level: CardLevel.manager,
            onTap: () {},
            child: const Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                BigNum(value: '5', unit: '張待簽 · 最久已等 2 天',
                    accent: AppColors.orange),
                SubLine('加班×3　請假×1　費用×1'),
              ],
            ),
          ),

          InfoCard(
            label: '異常雷達',
            icon: Icons.warning_amber_rounded,
            accent: AppColors.red,
            level: CardLevel.owner,
            child: Column(children: [
              AlertRow(
                title: '東區店 3 人未打卡',
                detail: '已過班表 20 分鐘',
                onTap: () {},
              ),
              AlertRow(
                title: '費用單 #0025 金額異常',
                detail: 'NT\$228,000 · 高於同類 4×',
                accent: AppColors.yellow,
                onTap: () {},
              ),
            ]),
          ),
        ],
      ),
    );

    await expectLater(
      find.byType(MaterialApp),
      matchesGoldenFile('goldens/home_wall.png'),
    );
  });
}
