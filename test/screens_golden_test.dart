import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sme_ops_app/core/theme/app_theme.dart';
import 'package:sme_ops_app/core/theme/kit.dart';

/// 把畫面算成 PNG，放在 test/goldens/。
///
/// 產生／更新：`flutter test --update-goldens test/screens_golden_test.dart`
/// 之後純跑 `flutter test` 會比對，版面被改壞會失敗。
///
/// 驗的是版面與樣式，不是資料正確性 —— 那是其他測試的事。
/// 測試環境沒有中文字型，中文會顯示成方框，看的是版面不是字。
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

  Future<void> phone(WidgetTester tester, Widget child) async {
    tester.view.physicalSize = const Size(1170, 2532);
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(frame(child));
    await tester.pumpAndSettle();
  }

  testWidgets('待我處理 — 依急迫度分組', (tester) async {
    await phone(
      tester,
      WidgetCard(
        title: '待我處理',
        icon: Icons.assignment_turned_in_rounded,
        accent: AppColors.red,
        trailing: CardMeta('全部 5 件', onTap: () {}),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const ProgressBar(value: .4),
            const GroupHeader(Urgency.overdue, count: 1),
            TaskCard(
              title: '王建豪 · 加班申請',
              source: '加班',
              sourceColor: AppColors.orange,
              step: '你這關：門市主管',
              hot: true,
              big: true,
              chips: const [
                StatusChip('已等 3 天',
                    color: AppColors.red, icon: Icons.schedule_rounded),
              ],
              how: '12/03 盤點支援 3 小時，本月累計 41 小時',
              howEmphasis: '接近 46 小時上限　',
              secondary: GhostButton(
                  label: '退回',
                  small: true,
                  color: AppColors.red,
                  onPressed: () {}),
              primary: ActionButton(
                  label: '核准',
                  small: true,
                  color: AppColors.green,
                  onPressed: () {}),
            ),
            const GroupHeader(Urgency.today, count: 2),
            TaskCard(
              title: '林雅婷 · 請假',
              source: '請假',
              sourceColor: AppColors.blue,
              step: '你這關：門市主管',
              chips: const [
                StatusChip('今天送出', color: AppColors.orange),
                StatusChip('特休 8 小時'),
              ],
              how: '12/05 ~ 12/05，剩餘特休 56 小時',
              secondary: GhostButton(
                  label: '退回',
                  small: true,
                  color: AppColors.red,
                  onPressed: () {}),
              primary: ActionButton(
                  label: '核准',
                  small: true,
                  color: AppColors.green,
                  onPressed: () {}),
            ),
            WaitingSection(children: const [
              WaitingRow(title: '陳怡君 · 補打卡 #310', status: '等區經理'),
              WaitingRow(title: '張敏 · 排休申請', status: '等 HR'),
            ]),
          ],
        ),
      ),
    );

    await expectLater(
      find.byType(MaterialApp),
      matchesGoldenFile('goldens/inbox.png'),
    );
  });

  testWidgets('首頁卡片', (tester) async {
    await phone(
      tester,
      Column(children: [
        WidgetCard(
          title: '今日打卡',
          icon: Icons.fingerprint_rounded,
          accent: AppColors.green,
          trailing: const StatusChip('上班中', color: AppColors.green),
          child: Column(children: [
            Row(children: [
              const Expanded(child: _Stamp(label: '上班', time: '08:41')),
              Container(width: 1, height: 38, color: AppColors.border),
              const Expanded(child: _Stamp(label: '下班', time: null)),
            ]),
            const SizedBox(height: 14),
            ActionButton(
                label: '下班打卡',
                icon: Icons.touch_app_rounded,
                color: AppColors.orange,
                onPressed: () {}),
          ]),
        ),
        WidgetCard(
          title: '我的班表',
          icon: Icons.calendar_month_rounded,
          accent: AppColors.purple,
          trailing: CardMeta('看整月', onTap: () {}),
          child: const Column(children: [
            InfoRow('今天', '13:00 – 22:00'),
            InfoRow('明天', '休', valueColor: AppColors.textMuted),
          ]),
        ),
        WidgetCard(
          title: '我送出的單',
          icon: Icons.outbox_rounded,
          accent: AppColors.blue,
          trailing: CardMeta('全部', onTap: () {}),
          child: const Column(children: [
            InfoRow('特休 #921', '已核准', dot: AppColors.green),
            InfoRow('加班 #1513', '待審核', dot: AppColors.orange),
          ]),
        ),
      ]),
    );

    await expectLater(
      find.byType(MaterialApp),
      matchesGoldenFile('goldens/home.png'),
    );
  });
}

class _Stamp extends StatelessWidget {
  const _Stamp({required this.label, required this.time});

  final String label;
  final String? time;

  @override
  Widget build(BuildContext context) {
    final has = time != null;
    return Column(children: [
      Text(label,
          style: const TextStyle(
              fontSize: 12.5,
              fontWeight: FontWeight.w700,
              color: AppColors.textMuted)),
      const SizedBox(height: 3),
      Text(time ?? '—',
          style: TextStyle(
              fontSize: 26,
              fontWeight: FontWeight.w800,
              height: 1.15,
              color: has ? AppColors.text : AppColors.textMuted)),
    ]);
  }
}
