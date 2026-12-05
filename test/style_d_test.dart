import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';

/// D ─ 克制、排版主導。
///
/// 前一版被說「蠻 AI 的」，而那個評語成立：圓角＋柔陰影＋2×2 彩色數字磚
/// 是生成式設計最常落入的公版，每個元素權重相同、對稱、安全、沒有判斷。
///
/// 這一版反過來做：
///   近乎單色 —— 暖灰底、近黑字，只有一個強調色，而且只用在真正要人注意的地方
///   排版扛層次 —— 大字用細體加負字距，小字用寬字距，對比來自字重與尺寸而非顏色
///   去框去陰影 —— 用 0.5px 細線與留白分隔，不用卡片
///   不對稱 —— 打卡區整版滿出，清單靠左對齊，不是等寬方格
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

  testWidgets('D 克制排版', (tester) async {
    tester.view.physicalSize = const Size(1170, 2200);
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(const _App());
    await tester.pumpAndSettle();
    await expectLater(
        find.byType(MaterialApp), matchesGoldenFile('goldens/style_d.png'));
  });
}

// 暖中性色。不用藍灰 —— 藍灰是後台管理介面的味道。
const _paper = Color(0xFFFAF9F7);
const _ink = Color(0xFF14130F);
const _ink2 = Color(0xFF55524B);
const _ink3 = Color(0xFF8E8A81);
const _rule = Color(0xFFE4E1DB);

/// 唯一的強調色。深赭 —— 不是科技藍，不會跟任何 SaaS 撞色。
const _accent = Color(0xFFA6472E);

class _App extends StatelessWidget {
  const _App();

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: ThemeData(fontFamily: 'CJK'),
      home: Scaffold(
        backgroundColor: _paper,
        body: SafeArea(
          child: ListView(
            padding: EdgeInsets.zero,
            children: const [
              _Top(),
              _ClockBlock(),
              _Rule(),
              _Section('待我處理', trailing: '4'),
              _Item('王建豪', '加班 · 盤點支援 3 小時', '已等 2 天', hot: true),
              _Item('林雅婷', '請假 · 特休 12/05 一天', '今天'),
              _Item('張敏', r'費用 · NT$ 12,800', '今天'),
              SizedBox(height: 36),
              _Section('今天'),
              _Item('班表', '中山店', '13:00 – 22:00'),
              _Item('特休剩餘', '本期至 2027/02', '56 小時'),
              SizedBox(height: 40),
            ],
          ),
        ),
      ),
    );
  }
}

class _Top extends StatelessWidget {
  const _Top();

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 18, 24, 0),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Expanded(
            child: Text('陳怡君',
                style: TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                    letterSpacing: 2.4,
                    color: _ink3)),
          ),
          Container(
            width: 7,
            height: 7,
            margin: const EdgeInsets.only(top: 5, right: 7),
            decoration:
                const BoxDecoration(color: _accent, shape: BoxShape.circle),
          ),
          const Text('上班中',
              style: TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                  letterSpacing: 1.2,
                  color: _ink)),
        ],
      ),
    );
  }
}

/// 打卡。整頁的重心，但不用卡片、不用顏色 —— 只用尺寸。
class _ClockBlock extends StatelessWidget {
  const _ClockBlock();

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 34, 24, 34),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // 大字用細體 + 負字距，這是「貴」的來源
          const Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text('08:41',
                  style: TextStyle(
                      fontSize: 76,
                      fontWeight: FontWeight.w200,
                      height: .95,
                      letterSpacing: -3.5,
                      color: _ink)),
              SizedBox(width: 14),
              Padding(
                padding: EdgeInsets.only(bottom: 12),
                child: Text('上班',
                    style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                        letterSpacing: 1.5,
                        color: _ink3)),
              ),
            ],
          ),
          const SizedBox(height: 10),
          const Text('中山店　·　班表 13:00 – 22:00',
              style: TextStyle(fontSize: 13.5, color: _ink2)),
          const SizedBox(height: 28),
          // 動作：細框、不填色。克制的介面不用實心大按鈕喊話。
          Row(children: [
            _Btn(label: '下班打卡', filled: true),
            const SizedBox(width: 10),
            _Btn(label: '外出'),
          ]),
        ],
      ),
    );
  }
}

class _Btn extends StatelessWidget {
  const _Btn({required this.label, this.filled = false});

  final String label;
  final bool filled;

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 46,
      padding: EdgeInsets.symmetric(horizontal: filled ? 28 : 20),
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: filled ? _ink : Colors.transparent,
        borderRadius: BorderRadius.circular(4),
        border: filled ? null : Border.all(color: _rule),
      ),
      child: Text(label,
          style: TextStyle(
              fontSize: 14.5,
              fontWeight: FontWeight.w600,
              letterSpacing: 2,
              color: filled ? _paper : _ink2)),
    );
  }
}

class _Rule extends StatelessWidget {
  const _Rule();

  @override
  Widget build(BuildContext context) =>
      Container(height: .5, color: _rule);
}

class _Section extends StatelessWidget {
  const _Section(this.title, {this.trailing});

  final String title;
  final String? trailing;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 30, 24, 14),
      child: Row(children: [
        Text(title,
            style: const TextStyle(
                fontSize: 12.5,
                fontWeight: FontWeight.w700,
                letterSpacing: 3,
                color: _ink3)),
        if (trailing != null) ...[
          const SizedBox(width: 10),
          Text(trailing!,
              style: const TextStyle(
                  fontSize: 12.5,
                  fontWeight: FontWeight.w700,
                  color: _accent)),
        ],
      ]),
    );
  }
}

/// 一列。靠細線分隔，不是卡片。
class _Item extends StatelessWidget {
  const _Item(this.name, this.detail, this.meta, {this.hot = false});

  final String name;
  final String detail;
  final String meta;
  final bool hot;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.fromLTRB(24, 15, 24, 15),
      decoration:
          const BoxDecoration(border: Border(top: BorderSide(color: _rule, width: .5))),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        if (hot)
          Container(
            width: 3,
            height: 34,
            margin: const EdgeInsets.only(right: 13, top: 2),
            color: _accent,
          ),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(name,
                  style: const TextStyle(
                      fontSize: 17,
                      fontWeight: FontWeight.w600,
                      height: 1.25,
                      color: _ink)),
              const SizedBox(height: 3),
              Text(detail,
                  style: const TextStyle(fontSize: 13, color: _ink3)),
            ],
          ),
        ),
        const SizedBox(width: 14),
        Padding(
          padding: const EdgeInsets.only(top: 2),
          child: Text(meta,
              style: TextStyle(
                  fontSize: 13.5,
                  fontWeight: hot ? FontWeight.w700 : FontWeight.w500,
                  color: hot ? _accent : _ink2)),
        ),
      ]),
    );
  }
}
