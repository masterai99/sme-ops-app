import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';

/// 三個風格方向，畫同一個首頁。
///
/// 目的是讓人直接看圖選，不要再靠文字描述來回猜。
/// 產生：`flutter test --update-goldens test/style_explore_test.dart`
///
/// 這些是獨立的探索稿，不依賴 app 的設計系統 —— 選定之後才會把
/// 選中的那套寫回 app_theme / kit。
/// 測試環境沒有中文字型，中文會算成方框，那樣看不出斷行與溢出。
/// 載入系統的正黑體只是為了讓探索稿看得懂，不影響 App 本身
/// （App 用的是 Noto Sans TC）。
Future<void> _loadCjk() async {
  for (final path in const [
    r'C:\Windows\Fonts\msjh.ttc',
    r'C:\Windows\Fonts\mingliu.ttc',
  ]) {
    final f = File(path);
    if (!f.existsSync()) continue;
    final loader = FontLoader('CJK')
      ..addFont(Future.value(f.readAsBytesSync().buffer.asByteData()));
    await loader.load();
    return;
  }
}

void main() {
  setUpAll(_loadCjk);

  Future<void> shot(WidgetTester tester, Widget app, String name) async {
    tester.view.physicalSize = const Size(1170, 2100);
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(app);
    await tester.pumpAndSettle();
    await expectLater(
        find.byType(MaterialApp), matchesGoldenFile('goldens/$name.png'));
  }

  testWidgets('A 深色主視覺', (t) => shot(t, const _AppA(), 'style_a'));
  testWidgets('B 大字留白', (t) => shot(t, const _AppB(), 'style_b'));
  testWidgets('C 彩色區塊', (t) => shot(t, const _AppC(), 'style_c'));
}

// ═════════════════════════════════════════════════════════════
// A ─ 深色主視覺：頂部深色英雄區，白卡片疊上去
//     與網頁版 ERP 的深色預設呼應，資訊密度高、對比強
// ═════════════════════════════════════════════════════════════
class _AppA extends StatelessWidget {
  const _AppA();

  static const ink = Color(0xFF0B1220);
  static const ink2 = Color(0xFF16203A);
  static const cyan = Color(0xFF22D3EE);
  static const bg = Color(0xFFF2F5F9);

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: ThemeData(fontFamily: 'CJK'),
      home: Scaffold(
        backgroundColor: bg,
        body: SafeArea(
          bottom: false,
          child: Column(children: [
            // 英雄區
            Container(
              width: double.infinity,
              padding: const EdgeInsets.fromLTRB(22, 20, 22, 46),
              decoration: const BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [ink, ink2],
                ),
                borderRadius:
                    BorderRadius.vertical(bottom: Radius.circular(28)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(children: [
                    const _Avatar(bg: cyan, fg: ink, text: '陳'),
                    const SizedBox(width: 12),
                    const Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('晚安，陳怡君',
                              style: TextStyle(
                                  fontSize: 20,
                                  fontWeight: FontWeight.w800,
                                  color: Colors.white)),
                          SizedBox(height: 2),
                          Text('中山店 · 12/5（六）',
                              style: TextStyle(
                                  fontSize: 13, color: Color(0xFF8FA3C0))),
                        ],
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.all(9),
                      decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: .08),
                          borderRadius: BorderRadius.circular(12)),
                      child: const Icon(Icons.notifications_none_rounded,
                          size: 21, color: Colors.white),
                    ),
                  ]),
                  const SizedBox(height: 26),
                  const Text('上班中　08:41',
                      style: TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w600,
                          color: cyan)),
                  const SizedBox(height: 6),
                  const Text('還沒打下班卡',
                      style: TextStyle(
                          fontSize: 30,
                          fontWeight: FontWeight.w800,
                          height: 1.15,
                          color: Colors.white)),
                ],
              ),
            ),
            Transform.translate(
              offset: const Offset(0, -26),
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16),
                child: Column(children: [
                  // 浮起的主動作
                  Container(
                    height: 62,
                    decoration: BoxDecoration(
                      color: const Color(0xFFF59E0B),
                      borderRadius: BorderRadius.circular(18),
                      boxShadow: [
                        BoxShadow(
                            color: const Color(0xFFF59E0B)
                                .withValues(alpha: .38),
                            blurRadius: 22,
                            offset: const Offset(0, 10)),
                      ],
                    ),
                    child: const Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(Icons.logout_rounded,
                            color: Colors.white, size: 23),
                        SizedBox(width: 9),
                        Text('下班打卡',
                            style: TextStyle(
                                fontSize: 18,
                                fontWeight: FontWeight.w800,
                                letterSpacing: 1,
                                color: Colors.white)),
                      ],
                    ),
                  ),
                  const SizedBox(height: 18),
                  _CardA(
                    title: '待我處理',
                    accent: const Color(0xFFEF4444),
                    badge: '4',
                    child: Column(children: [
                      _RowA('王建豪 · 加班', '已等 2 天',
                          color: const Color(0xFFEF4444)),
                      _RowA('林雅婷 · 請假', '今天送出',
                          color: const Color(0xFFF59E0B)),
                    ]),
                  ),
                  _CardA(
                    title: '我的班表',
                    accent: const Color(0xFF8B5CF6),
                    child: Column(children: [
                      _RowA('今天', '13:00 – 22:00'),
                      _RowA('明天', '休'),
                    ]),
                  ),
                ]),
              ),
            ),
          ]),
        ),
      ),
    );
  }
}

class _CardA extends StatelessWidget {
  const _CardA(
      {required this.title,
      required this.accent,
      required this.child,
      this.badge});

  final String title;
  final Color accent;
  final Widget child;
  final String? badge;

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 14),
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        boxShadow: const [
          BoxShadow(
              color: Color(0x14101828), blurRadius: 20, offset: Offset(0, 6)),
        ],
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Container(width: 4, height: 17, color: accent),
          const SizedBox(width: 9),
          Text(title,
              style: const TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w800,
                  color: Color(0xFF0B1220))),
          const Spacer(),
          if (badge != null)
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 2),
              decoration: BoxDecoration(
                  color: accent, borderRadius: BorderRadius.circular(999)),
              child: Text(badge!,
                  style: const TextStyle(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w800,
                      color: Colors.white)),
            ),
        ]),
        const SizedBox(height: 12),
        child,
      ]),
    );
  }
}

class _RowA extends StatelessWidget {
  const _RowA(this.k, this.v, {this.color});

  final String k;
  final String v;
  final Color? color;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 7),
        child: Row(children: [
          Expanded(
              child: Text(k,
                  style: const TextStyle(
                      fontSize: 14.5, color: Color(0xFF475569)))),
          Text(v,
              style: TextStyle(
                  fontSize: 14.5,
                  fontWeight: FontWeight.w700,
                  color: color ?? const Color(0xFF0B1220))),
        ]),
      );
}

// ═════════════════════════════════════════════════════════════
// B ─ 大字留白：無邊框、無底色方塊，靠字級與留白做層次
//     看起來最安靜、最像近年的精品級 App
// ═════════════════════════════════════════════════════════════
class _AppB extends StatelessWidget {
  const _AppB();

  static const ink = Color(0xFF111418);
  static const sub = Color(0xFF6B7280);
  static const line = Color(0xFFECEEF2);
  static const accent = Color(0xFF111418);

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: ThemeData(fontFamily: 'CJK'),
      home: Scaffold(
        backgroundColor: Colors.white,
        body: SafeArea(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(24, 16, 24, 24),
            children: [
              Row(children: [
                const Expanded(
                  child: Text('陳怡君',
                      style: TextStyle(
                          fontSize: 15,
                          fontWeight: FontWeight.w600,
                          color: sub)),
                ),
                Container(
                  width: 8,
                  height: 8,
                  decoration: const BoxDecoration(
                      color: Color(0xFF16A34A), shape: BoxShape.circle),
                ),
                const SizedBox(width: 6),
                const Text('上班中',
                    style: TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w600,
                        color: ink)),
              ]),
              const SizedBox(height: 40),
              const Text('08:41',
                  style: TextStyle(
                      fontSize: 72,
                      fontWeight: FontWeight.w300,
                      height: 1,
                      letterSpacing: -2,
                      color: ink)),
              const SizedBox(height: 8),
              const Text('今天上班打卡　·　班表 13:00–22:00',
                  style: TextStyle(fontSize: 14, color: sub)),
              const SizedBox(height: 32),
              Container(
                height: 56,
                decoration: BoxDecoration(
                    color: accent, borderRadius: BorderRadius.circular(28)),
                child: const Center(
                  child: Text('下班打卡',
                      style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w700,
                          letterSpacing: 2,
                          color: Colors.white)),
                ),
              ),
              const SizedBox(height: 46),
              const _SectB('待我處理', '4'),
              const _ItemB('王建豪 · 加班', '已等 2 天', hot: true),
              const _ItemB('林雅婷 · 請假', '今天送出'),
              const _ItemB('張敏 · 費用申請', '今天送出'),
              const SizedBox(height: 38),
              const _SectB('我的班表', null),
              const _ItemB('今天', '13:00 – 22:00'),
              const _ItemB('明天', '休'),
            ],
          ),
        ),
      ),
    );
  }
}

class _SectB extends StatelessWidget {
  const _SectB(this.title, this.count);

  final String title;
  final String? count;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(bottom: 10),
        child: Row(children: [
          Text(title,
              style: const TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 1.5,
                  color: _AppB.sub)),
          if (count != null) ...[
            const SizedBox(width: 8),
            Text(count!,
                style: const TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w700,
                    color: Color(0xFFDC2626))),
          ],
        ]),
      );
}

class _ItemB extends StatelessWidget {
  const _ItemB(this.title, this.meta, {this.hot = false});

  final String title;
  final String meta;
  final bool hot;

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(vertical: 16),
        decoration: const BoxDecoration(
            border: Border(bottom: BorderSide(color: _AppB.line))),
        child: Row(children: [
          Expanded(
            child: Text(title,
                style: const TextStyle(
                    fontSize: 17,
                    fontWeight: FontWeight.w600,
                    color: _AppB.ink)),
          ),
          Text(meta,
              style: TextStyle(
                  fontSize: 14,
                  fontWeight: hot ? FontWeight.w700 : FontWeight.w400,
                  color: hot ? const Color(0xFFDC2626) : _AppB.sub)),
          const SizedBox(width: 6),
          const Icon(Icons.chevron_right_rounded,
              size: 20, color: Color(0xFFC3C9D4)),
        ]),
      );
}

// ═════════════════════════════════════════════════════════════
// C ─ 彩色區塊：每個功能一個飽和色塊，大圖示、圓潤
//     最活潑、辨識度最高，適合不熟手機的使用者
// ═════════════════════════════════════════════════════════════
class _AppC extends StatelessWidget {
  const _AppC();

  static const bg = Color(0xFFF7F8FB);
  static const ink = Color(0xFF1A1D29);

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: ThemeData(fontFamily: 'CJK'),
      home: Scaffold(
        backgroundColor: bg,
        body: SafeArea(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(18, 14, 18, 24),
            children: [
              Row(children: [
                const _Avatar(
                    bg: Color(0xFF6366F1), fg: Colors.white, text: '陳'),
                const SizedBox(width: 12),
                const Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('晚安，陳怡君',
                          style: TextStyle(
                              fontSize: 19,
                              fontWeight: FontWeight.w800,
                              color: ink)),
                      Text('中山店 · 12/5（六）',
                          style: TextStyle(
                              fontSize: 13, color: Color(0xFF8A90A3))),
                    ],
                  ),
                ),
              ]),
              const SizedBox(height: 20),
              // 主動作：大色塊
              Container(
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [Color(0xFF10B981), Color(0xFF059669)],
                  ),
                  borderRadius: BorderRadius.circular(24),
                  boxShadow: [
                    BoxShadow(
                        color: const Color(0xFF10B981).withValues(alpha: .35),
                        blurRadius: 24,
                        offset: const Offset(0, 10)),
                  ],
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(children: [
                      Container(
                        padding: const EdgeInsets.all(10),
                        decoration: BoxDecoration(
                            color: Colors.white.withValues(alpha: .2),
                            borderRadius: BorderRadius.circular(14)),
                        child: const Icon(Icons.fingerprint_rounded,
                            size: 26, color: Colors.white),
                      ),
                      const SizedBox(width: 14),
                      const Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text('上班 08:41',
                                style: TextStyle(
                                    fontSize: 13.5,
                                    fontWeight: FontWeight.w600,
                                    color: Color(0xCCFFFFFF))),
                            SizedBox(height: 2),
                            Text('還沒打下班卡',
                                style: TextStyle(
                                    fontSize: 22,
                                    fontWeight: FontWeight.w800,
                                    color: Colors.white)),
                          ],
                        ),
                      ),
                    ]),
                    const SizedBox(height: 16),
                    Container(
                      height: 48,
                      decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(14)),
                      child: const Center(
                        child: Text('下班打卡',
                            style: TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w800,
                                color: Color(0xFF059669))),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 18),
              Row(children: [
                Expanded(
                    child: _TileC(
                        icon: Icons.assignment_turned_in_rounded,
                        label: '待我處理',
                        value: '4 件',
                        color: Color(0xFFEF4444))),
                SizedBox(width: 12),
                Expanded(
                    child: _TileC(
                        icon: Icons.calendar_month_rounded,
                        label: '今天班表',
                        value: '13–22',
                        color: Color(0xFF8B5CF6))),
              ]),
              const SizedBox(height: 12),
              const Row(children: [
                Expanded(
                    child: _TileC(
                        icon: Icons.beach_access_rounded,
                        label: '特休剩餘',
                        value: '56 時',
                        color: Color(0xFF0EA5E9))),
                SizedBox(width: 12),
                Expanded(
                    child: _TileC(
                        icon: Icons.payments_rounded,
                        label: '上月實發',
                        value: '46,337',
                        color: Color(0xFFF59E0B))),
              ]),
              const SizedBox(height: 22),
              const Text('待我處理',
                  style: TextStyle(
                      fontSize: 16, fontWeight: FontWeight.w800, color: ink)),
              const SizedBox(height: 10),
              const _ItemC('王建豪 · 加班', '已等 2 天', Color(0xFFEF4444)),
              const _ItemC('林雅婷 · 請假', '今天送出', Color(0xFFF59E0B)),
            ],
          ),
        ),
      ),
    );
  }
}

class _TileC extends StatelessWidget {
  const _TileC(
      {required this.icon,
      required this.label,
      required this.value,
      required this.color});

  final IconData icon;
  final String label;
  final String value;
  final Color color;

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(20),
          boxShadow: const [
            BoxShadow(
                color: Color(0x0F1A1D29),
                blurRadius: 14,
                offset: Offset(0, 4)),
          ],
        ),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Container(
            padding: const EdgeInsets.all(9),
            decoration: BoxDecoration(
                color: color.withValues(alpha: .12),
                borderRadius: BorderRadius.circular(13)),
            child: Icon(icon, size: 21, color: color),
          ),
          const SizedBox(height: 12),
          Text(value,
              style: const TextStyle(
                  fontSize: 21,
                  fontWeight: FontWeight.w800,
                  color: _AppC.ink)),
          const SizedBox(height: 1),
          Text(label,
              style:
                  const TextStyle(fontSize: 12.5, color: Color(0xFF8A90A3))),
        ]),
      );
}

class _ItemC extends StatelessWidget {
  const _ItemC(this.title, this.meta, this.color);

  final String title;
  final String meta;
  final Color color;

  @override
  Widget build(BuildContext context) => Container(
        margin: const EdgeInsets.only(bottom: 10),
        padding: const EdgeInsets.all(15),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18),
          boxShadow: const [
            BoxShadow(
                color: Color(0x0D1A1D29),
                blurRadius: 12,
                offset: Offset(0, 3)),
          ],
        ),
        child: Row(children: [
          Container(
              width: 5,
              height: 34,
              decoration: BoxDecoration(
                  color: color, borderRadius: BorderRadius.circular(3))),
          const SizedBox(width: 13),
          Expanded(
            child: Text(title,
                style: const TextStyle(
                    fontSize: 15.5,
                    fontWeight: FontWeight.w700,
                    color: _AppC.ink)),
          ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(
                color: color.withValues(alpha: .12),
                borderRadius: BorderRadius.circular(999)),
            child: Text(meta,
                style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w800,
                    color: color)),
          ),
        ]),
      );
}

// ─────────────────────────────────────────────────────────────
class _Avatar extends StatelessWidget {
  const _Avatar({required this.bg, required this.fg, required this.text});

  final Color bg;
  final Color fg;
  final String text;

  @override
  Widget build(BuildContext context) => Container(
        width: 44,
        height: 44,
        alignment: Alignment.center,
        decoration: BoxDecoration(color: bg, shape: BoxShape.circle),
        child: Text(text,
            style: TextStyle(
                fontSize: 19, fontWeight: FontWeight.w800, color: fg)),
      );
}
