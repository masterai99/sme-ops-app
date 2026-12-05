import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';

/// E ─ 照使用者提供的參照（星頻 ASTRO8）重做。
///
/// 從那張截圖拆出來、真正造成質感差距的是這幾件事：
///   卡片有柔和漸層底與內嵌細框，不是平白色 ← 差最多的一項
///   黑色膠囊按鈕壓在柔底上，對比強
///   卡片內有層次：小標籤 · 補充 → 大標題 → 內文 → 動作
///   底部導覽是浮起的黑色膠囊，中央凸起圓鈕帶環
///   圓角大、暖色基調
///
/// 顏色依指示收斂：不要那麼鮮豔，改用暖砂 + 墨綠一個強調色。
void main() {
  setUpAll(() async {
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
  });

  testWidgets('E 參照版', (tester) async {
    tester.view.physicalSize = const Size(1170, 2340);
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(const _App());
    await tester.pumpAndSettle();
    await expectLater(
        find.byType(MaterialApp), matchesGoldenFile('goldens/style_e.png'));
  });
}

const _paper = Color(0xFFFBFAF6);
const _ink = Color(0xFF17150F);
const _ink2 = Color(0xFF5D584C);
const _ink3 = Color(0xFF96907F);
const _hair = Color(0x1A17150F);

/// 單一強調色：墨綠。沉穩、不搶眼，但在暖底上夠清楚。
const _accent = Color(0xFF2F6B52);

class _App extends StatelessWidget {
  const _App();

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: ThemeData(fontFamily: 'CJK'),
      home: Scaffold(
        backgroundColor: _paper,
        body: Stack(children: [
          ListView(
            padding: const EdgeInsets.fromLTRB(18, 0, 18, 140),
            children: const [
              SafeArea(bottom: false, child: _Head()),
              SizedBox(height: 16),
              _Quick(),
              SizedBox(height: 18),
              _ClockCard(),
              SizedBox(height: 14),
              _PendingCard(),
              SizedBox(height: 14),
              _Row2(),
            ],
          ),
          const Align(alignment: Alignment.bottomCenter, child: _NavBar()),
        ]),
      ),
    );
  }
}

class _Head extends StatelessWidget {
  const _Head();

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: 10),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          const Expanded(
            child: Text('12月5日 星期六',
                style: TextStyle(fontSize: 13, color: _ink3)),
          ),
          Container(
            padding: const EdgeInsets.fromLTRB(12, 6, 10, 6),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(999),
              border: Border.all(color: _hair),
            ),
            child: Row(mainAxisSize: MainAxisSize.min, children: [
              Container(
                width: 7,
                height: 7,
                decoration: const BoxDecoration(
                    color: _accent, shape: BoxShape.circle),
              ),
              const SizedBox(width: 6),
              const Text('上班中',
                  style: TextStyle(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w600,
                      color: _ink)),
            ]),
          ),
        ]),
        const SizedBox(height: 8),
        const Text('晚安，陳怡君',
            style: TextStyle(
                fontSize: 27,
                fontWeight: FontWeight.w700,
                letterSpacing: -.5,
                color: _ink)),
      ]),
    );
  }
}

/// 帶漸層底與內嵌細框的卡片。這是整個質感的來源。
/// 快捷列。參照裡最上面那排圓形入口 —— 常用的東西不用捲就按得到。
class _Quick extends StatelessWidget {
  const _Quick();

  @override
  Widget build(BuildContext context) {
    return const Row(children: [
      _QuickItem(Icons.event_note_outlined, '班表', Color(0xFFE6EDF6)),
      SizedBox(width: 18),
      _QuickItem(Icons.beach_access_outlined, '請假', Color(0xFFF0EAF6)),
      SizedBox(width: 18),
      _QuickItem(Icons.more_time_outlined, '加班', Color(0xFFF6EFE6)),
      SizedBox(width: 18),
      _QuickItem(Icons.account_balance_wallet_outlined, '薪資', Color(0xFFE6F2EC)),
    ]);
  }
}

class _QuickItem extends StatelessWidget {
  const _QuickItem(this.icon, this.label, this.bg);

  final IconData icon;
  final String label;
  final Color bg;

  @override
  Widget build(BuildContext context) {
    return Column(children: [
      Container(
        width: 56,
        height: 56,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: bg,
          shape: BoxShape.circle,
          border: Border.all(color: Colors.white, width: 2),
          boxShadow: const [
            BoxShadow(
                color: Color(0x0F17150F),
                blurRadius: 10,
                offset: Offset(0, 4)),
          ],
        ),
        child: Icon(icon, size: 23, color: _ink2),
      ),
      const SizedBox(height: 7),
      Text(label,
          style: const TextStyle(
              fontSize: 12, fontWeight: FontWeight.w600, color: _ink2)),
    ]);
  }
}

class _SoftCard extends StatelessWidget {
  const _SoftCard({
    required this.colors,
    required this.child,
    this.framed = true,
    this.padding = const EdgeInsets.fromLTRB(22, 22, 22, 22),
  });

  final List<Color> colors;
  final Widget child;
  final bool framed;
  final EdgeInsets padding;

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(24),
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: colors,
        ),
        boxShadow: const [
          BoxShadow(
              color: Color(0x0F17150F), blurRadius: 18, offset: Offset(0, 6)),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(24),
        child: Stack(children: [
          // 左上角的柔光。參照裡的卡片之所以有空氣感，是因為有光源方向，
          // 不是整片平塗。
          Positioned.fill(
            child: DecoratedBox(
              decoration: BoxDecoration(
                gradient: RadialGradient(
                  center: const Alignment(-.75, -1),
                  radius: 1.25,
                  colors: [
                    Colors.white.withValues(alpha: .72),
                    Colors.white.withValues(alpha: 0),
                  ],
                ),
              ),
            ),
          ),
          Container(
            margin: framed ? const EdgeInsets.all(8) : EdgeInsets.zero,
            decoration: framed
                ? BoxDecoration(
                    borderRadius: BorderRadius.circular(17),
                    border: Border.all(
                        color: Colors.white.withValues(alpha: .9), width: 1.2),
                  )
                : null,
            padding: padding,
            child: child,
          ),
        ]),
      ),
    );
  }
}

/// 小標籤 · 補充
class _Eyebrow extends StatelessWidget {
  const _Eyebrow(this.a, {this.b, this.color = _ink2});

  final String a;
  final String? b;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Row(children: [
      Text(a,
          style: TextStyle(
              fontSize: 12.5, fontWeight: FontWeight.w700, color: color)),
      if (b != null) ...[
        Text('　·　',
            style: TextStyle(fontSize: 12.5, color: color.withValues(alpha: .6))),
        Text(b!,
            style: TextStyle(
                fontSize: 12.5,
                fontWeight: FontWeight.w600,
                color: color.withValues(alpha: .75))),
      ],
    ]);
  }
}

/// 黑色膠囊按鈕 + 箭頭
class _Pill extends StatelessWidget {
  const _Pill(this.label, {this.arrow = true, this.color = _ink, this.fg});

  final String label;
  final bool arrow;
  final Color color;
  final Color? fg;

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 46,
      padding: const EdgeInsets.symmetric(horizontal: 22),
      decoration: BoxDecoration(
          color: color, borderRadius: BorderRadius.circular(999)),
      child: Row(mainAxisSize: MainAxisSize.min, children: [
        Text(label,
            style: TextStyle(
                fontSize: 15,
                fontWeight: FontWeight.w700,
                color: fg ?? Colors.white)),
        if (arrow) ...[
          const SizedBox(width: 8),
          Icon(Icons.arrow_forward_rounded,
              size: 17, color: fg ?? Colors.white),
        ],
      ]),
    );
  }
}

class _ClockCard extends StatelessWidget {
  const _ClockCard();

  @override
  Widget build(BuildContext context) {
    return _SoftCard(
      colors: const [
        Color(0xFFF2F7EF),
        Color(0xFFDCE8DB),
        Color(0xFFCEDFCF),
      ],
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        const _Eyebrow('今日打卡', b: '班表 13:00 – 22:00', color: _accent),
        const SizedBox(height: 12),
        const Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
          Text('08:41',
              style: TextStyle(
                  fontSize: 44,
                  fontWeight: FontWeight.w700,
                  height: 1,
                  letterSpacing: -1.5,
                  color: _ink)),
          SizedBox(width: 10),
          Padding(
            padding: EdgeInsets.only(bottom: 5),
            child: Text('已上班　·　尚未打下班卡',
                style: TextStyle(fontSize: 13.5, color: _ink2)),
          ),
        ]),
        const SizedBox(height: 16),
        const Text('目前在 中山店，距門市 18 公尺',
            style: TextStyle(fontSize: 14, height: 1.6, color: _ink2)),
        const SizedBox(height: 18),
        Row(children: const [
          _Pill('下班打卡'),
          SizedBox(width: 10),
          _Pill('外出', arrow: false, color: Colors.white, fg: _ink),
        ]),
      ]),
    );
  }
}

class _PendingCard extends StatelessWidget {
  const _PendingCard();

  @override
  Widget build(BuildContext context) {
    return _SoftCard(
      colors: const [
        Color(0xFFFEF8EE),
        Color(0xFFF7E8CF),
        Color(0xFFF2DCBB),
      ],
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          const Expanded(
              child: _Eyebrow('待我處理', b: '4 件', color: Color(0xFF8A6126))),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
            decoration: BoxDecoration(
              color: const Color(0xFFB3472F),
              borderRadius: BorderRadius.circular(999),
            ),
            child: const Text('1 件逾期',
                style: TextStyle(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w700,
                    color: Colors.white)),
          ),
        ]),
        const SizedBox(height: 12),
        const Text('王建豪的加班單等你 2 天了',
            style: TextStyle(
                fontSize: 21,
                fontWeight: FontWeight.w700,
                height: 1.35,
                letterSpacing: -.3,
                color: _ink)),
        const SizedBox(height: 8),
        const Text('12/03 盤點支援 3 小時。本月他已累計 41 小時，\n接近 46 小時上限。',
            style: TextStyle(fontSize: 14, height: 1.65, color: _ink2)),
        const SizedBox(height: 18),
        Row(children: const [
          _Pill('去簽核'),
          SizedBox(width: 10),
          _Pill('看全部', arrow: false, color: Colors.white, fg: _ink),
        ]),
      ]),
    );
  }
}

class _Row2 extends StatelessWidget {
  const _Row2();

  @override
  Widget build(BuildContext context) {
    return const Row(children: [
      Expanded(child: _Mini('我的班表', '13:00', '– 22:00　中山店')),
      SizedBox(width: 13),
      Expanded(child: _Mini('特休剩餘', '56', '小時　至 2027/02')),
    ]);
  }
}

class _Mini extends StatelessWidget {
  const _Mini(this.label, this.value, this.sub);

  final String label;
  final String value;
  final String sub;

  @override
  Widget build(BuildContext context) {
    return _SoftCard(
      framed: false,
      padding: const EdgeInsets.fromLTRB(18, 17, 16, 17),
      colors: const [Colors.white, Color(0xFFF7F5EF)],
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(label,
            style: const TextStyle(
                fontSize: 12.5, fontWeight: FontWeight.w700, color: _ink3)),
        const SizedBox(height: 12),
        Text(value,
            style: const TextStyle(
                fontSize: 25,
                fontWeight: FontWeight.w700,
                height: 1,
                letterSpacing: -.8,
                color: _ink)),
        const SizedBox(height: 5),
        Text(sub,
            style: const TextStyle(fontSize: 11.5, color: _ink3)),
      ]),
    );
  }
}

/// 浮起的黑色膠囊導覽，中央凸起圓鈕。
class _NavBar extends StatelessWidget {
  const _NavBar();

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 0, 16, 22),
      child: SizedBox(
        height: 74,
        child: Stack(alignment: Alignment.bottomCenter, children: [
          Container(
            height: 62,
            decoration: BoxDecoration(
              color: _ink,
              borderRadius: BorderRadius.circular(999),
              boxShadow: const [
                BoxShadow(
                    color: Color(0x3317150F),
                    blurRadius: 22,
                    offset: Offset(0, 8)),
              ],
            ),
            child: const Row(children: [
              Expanded(child: _NavItem(Icons.home_outlined, '首頁', true)),
              Expanded(child: _NavItem(Icons.event_note_outlined, '班表', false)),
              SizedBox(width: 66),
              Expanded(
                  child: _NavItem(
                      Icons.notifications_none_outlined, '通知', false)),
              Expanded(child: _NavItem(Icons.person_outline, '我的', false)),
            ]),
          ),
          Positioned(
            bottom: 24,
            child: Container(
              width: 58,
              height: 58,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: _paper,
                shape: BoxShape.circle,
                border: Border.all(color: _accent, width: 2),
                boxShadow: const [
                  BoxShadow(
                      color: Color(0x2617150F),
                      blurRadius: 14,
                      offset: Offset(0, 5)),
                ],
              ),
              child: const Icon(Icons.add_rounded, size: 27, color: _accent),
            ),
          ),
        ]),
      ),
    );
  }
}

class _NavItem extends StatelessWidget {
  const _NavItem(this.icon, this.label, this.on);

  final IconData icon;
  final String label;
  final bool on;

  @override
  Widget build(BuildContext context) {
    final c = on ? Colors.white : const Color(0xFF8C887C);
    return Column(mainAxisAlignment: MainAxisAlignment.center, children: [
      Icon(icon, size: 20, color: c),
      const SizedBox(height: 3),
      Text(label,
          style: TextStyle(
              fontSize: 10.5,
              fontWeight: on ? FontWeight.w700 : FontWeight.w500,
              color: c)),
    ]);
  }
}
