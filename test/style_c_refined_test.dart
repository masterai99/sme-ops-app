import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';

/// C 方向的精修版。
///
/// 草稿版之所以看起來廉價，是執行不是方向。這一版改掉四件事：
///   高飽和原色 → 降飽和、色彩只當重點不當底
///   硬陰影粗邊框 → 柔和多層陰影、不用邊框
///   內距擠 → 留白給足
///   Material 預設圖示 → lucide 細線（與網頁版 lucide-react 同一套）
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

  testWidgets('C 精修', (tester) async {
    tester.view.physicalSize = const Size(1170, 2200);
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(const _App());
    await tester.pumpAndSettle();
    await expectLater(
        find.byType(MaterialApp), matchesGoldenFile('goldens/style_c2.png'));
  });
}

// ── 降飽和的色票 ──
// 原本是 #10B981 / #EF4444 這種螢光級飽和度，改成帶灰的版本。
// 同一個色相，但不刺眼，疊在白底上才有高級感。
const _ink = Color(0xFF14161C);
const _sub = Color(0xFF6E7685);
const _mut = Color(0xFF9AA1AF);
const _bg = Color(0xFFF6F7F9);

const _teal = Color(0xFF0E9F8A); // 打卡
const _rose = Color(0xFFD9566B); // 待辦
const _indigo = Color(0xFF6172C9); // 班表
const _sky = Color(0xFF3E92C4); // 假期
const _amber = Color(0xFFC98A3E); // 薪資

class _App extends StatelessWidget {
  const _App();

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: ThemeData(fontFamily: 'CJK'),
      home: Scaffold(
        backgroundColor: _bg,
        body: SafeArea(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(20, 18, 20, 28),
            children: const [
              _Head(),
              SizedBox(height: 22),
              _ClockHero(),
              SizedBox(height: 16),
              _Tiles(),
              SizedBox(height: 26),
              _SectionTitle('待我處理', count: 4),
              SizedBox(height: 12),
              _Task('王建豪 · 加班', '盤點支援 3 小時', '已等 2 天', _rose, true),
              _Task('林雅婷 · 請假', '特休 12/05 一天', '今天送出', _amber, false),
            ],
          ),
        ),
      ),
    );
  }
}

class _Head extends StatelessWidget {
  const _Head();

  @override
  Widget build(BuildContext context) {
    return Row(children: [
      Container(
        width: 46,
        height: 46,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: _ink,
          borderRadius: BorderRadius.circular(16),
        ),
        child: const Text('陳',
            style: TextStyle(
                fontSize: 18, fontWeight: FontWeight.w700, color: Colors.white)),
      ),
      const SizedBox(width: 13),
      const Expanded(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('晚安，陳怡君',
                style: TextStyle(
                    fontSize: 19,
                    fontWeight: FontWeight.w700,
                    letterSpacing: -.2,
                    color: _ink)),
            SizedBox(height: 2),
            Text('中山店　12/5（六）',
                style: TextStyle(fontSize: 13, color: _mut)),
          ],
        ),
      ),
      Container(
        width: 42,
        height: 42,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(14),
          boxShadow: const [
            BoxShadow(
                color: Color(0x0A14161C),
                blurRadius: 10,
                offset: Offset(0, 3)),
          ],
        ),
        child: Icon(Icons.notifications_none_outlined, size: 19, color: _sub),
      ),
    ]);
  }
}

/// 打卡主卡。色彩只鋪在這一張，其餘保持白 —— 整頁才有重心。
class _ClockHero extends StatelessWidget {
  const _ClockHero();

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.fromLTRB(22, 22, 22, 20),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF12AE96), _teal],
        ),
        borderRadius: BorderRadius.circular(26),
        boxShadow: [
          BoxShadow(
              color: _teal.withValues(alpha: .26),
              blurRadius: 28,
              offset: const Offset(0, 12)),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(children: [
            const Icon(Icons.fingerprint_outlined,
                size: 17, color: Color(0xCCFFFFFF)),
            const SizedBox(width: 7),
            const Text('上班中',
                style: TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                    color: Color(0xCCFFFFFF))),
            const Spacer(),
            Container(
              padding:
                  const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
              decoration: BoxDecoration(
                color: Colors.white.withValues(alpha: .18),
                borderRadius: BorderRadius.circular(999),
              ),
              child: const Text('班表 13:00–22:00',
                  style: TextStyle(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w600,
                      color: Colors.white)),
            ),
          ]),
          const SizedBox(height: 18),
          Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
            const Text('08:41',
                style: TextStyle(
                    fontSize: 46,
                    fontWeight: FontWeight.w700,
                    height: 1,
                    letterSpacing: -1.5,
                    color: Colors.white)),
            const SizedBox(width: 10),
            const Padding(
              padding: EdgeInsets.only(bottom: 5),
              child: Text('上班打卡',
                  style: TextStyle(
                      fontSize: 13.5,
                      fontWeight: FontWeight.w600,
                      color: Color(0xB3FFFFFF))),
            ),
          ]),
          const SizedBox(height: 20),
          Container(
            height: 52,
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const Icon(Icons.logout_outlined, size: 18, color: _teal),
                SizedBox(width: 8),
                Text('下班打卡',
                    style: TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w700,
                        color: _teal)),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _Tiles extends StatelessWidget {
  const _Tiles();

  @override
  Widget build(BuildContext context) {
    return Column(children: [
      Row(children: [
        Expanded(
            child: _Tile(Icons.inbox_outlined, '4', '待我處理', _rose)),
        SizedBox(width: 13),
        Expanded(
            child: _Tile(Icons.calendar_today_outlined, '13–22', '今天班表', _indigo)),
      ]),
      SizedBox(height: 13),
      Row(children: [
        Expanded(child: _Tile(Icons.wb_sunny_outlined, '56', '特休剩餘（時）', _sky)),
        SizedBox(width: 13),
        Expanded(child: _Tile(Icons.account_balance_wallet_outlined, '46,337', '上月實發', _amber)),
      ]),
    ]);
  }
}

class _Tile extends StatelessWidget {
  const _Tile(this.icon, this.value, this.label, this.color);

  final IconData icon;
  final String value;
  final String label;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.fromLTRB(18, 18, 18, 17),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(22),
        boxShadow: const [
          BoxShadow(
              color: Color(0x0814161C), blurRadius: 2, offset: Offset(0, 1)),
          BoxShadow(
              color: Color(0x0F14161C), blurRadius: 18, offset: Offset(0, 6)),
        ],
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Icon(icon, size: 20, color: color),
        const SizedBox(height: 16),
        Text(value,
            style: const TextStyle(
                fontSize: 24,
                fontWeight: FontWeight.w700,
                height: 1,
                letterSpacing: -.5,
                color: _ink)),
        const SizedBox(height: 5),
        Text(label, style: const TextStyle(fontSize: 12.5, color: _mut)),
      ]),
    );
  }
}

class _SectionTitle extends StatelessWidget {
  const _SectionTitle(this.text, {this.count});

  final String text;
  final int? count;

  @override
  Widget build(BuildContext context) {
    return Row(children: [
      Text(text,
          style: const TextStyle(
              fontSize: 16.5, fontWeight: FontWeight.w700, color: _ink)),
      if (count != null) ...[
        const SizedBox(width: 8),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 1),
          decoration: BoxDecoration(
            color: _rose.withValues(alpha: .12),
            borderRadius: BorderRadius.circular(999),
          ),
          child: Text('$count',
              style: const TextStyle(
                  fontSize: 12, fontWeight: FontWeight.w700, color: _rose)),
        ),
      ],
      const Spacer(),
      const Text('全部',
          style: TextStyle(
              fontSize: 13, fontWeight: FontWeight.w600, color: _sub)),
      const SizedBox(width: 2),
      const Icon(Icons.arrow_forward_ios_rounded, size: 15, color: _mut),
    ]);
  }
}

class _Task extends StatelessWidget {
  const _Task(this.title, this.detail, this.meta, this.color, this.hot);

  final String title;
  final String detail;
  final String meta;
  final Color color;
  final bool hot;

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 11),
      padding: const EdgeInsets.fromLTRB(18, 16, 16, 16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        boxShadow: const [
          BoxShadow(
              color: Color(0x0814161C), blurRadius: 2, offset: Offset(0, 1)),
          BoxShadow(
              color: Color(0x0D14161C), blurRadius: 16, offset: Offset(0, 5)),
        ],
      ),
      child: Row(children: [
        Container(
          width: 40,
          height: 40,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: color.withValues(alpha: .11),
            borderRadius: BorderRadius.circular(14),
          ),
          child: Icon(hot ? Icons.alarm_outlined : Icons.description_outlined,
              size: 18, color: color),
        ),
        const SizedBox(width: 14),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(title,
                  style: const TextStyle(
                      fontSize: 15.5,
                      fontWeight: FontWeight.w700,
                      color: _ink)),
              const SizedBox(height: 3),
              Text(detail,
                  style: const TextStyle(fontSize: 12.5, color: _mut)),
            ],
          ),
        ),
        const SizedBox(width: 10),
        Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
          Text(meta,
              style: TextStyle(
                  fontSize: 12.5,
                  fontWeight: FontWeight.w700,
                  color: hot ? _rose : _sub)),
          const SizedBox(height: 6),
          const Icon(Icons.arrow_forward_ios_rounded, size: 16, color: _mut),
        ]),
      ]),
    );
  }
}
