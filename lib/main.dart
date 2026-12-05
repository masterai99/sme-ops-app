import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import 'app/router.dart';
import 'core/auth/line_login.dart';
import 'core/data/demo_mode.dart';
import 'core/theme/app_theme.dart';

/// Supabase 連線資訊以 --dart-define 帶入，不寫進版控。
///
///   flutter run \
///     --dart-define=SUPABASE_URL=https://xxx.supabase.co \
///     --dart-define=SUPABASE_ANON_KEY=eyJ...
const supabaseUrl = String.fromEnvironment('SUPABASE_URL');
const supabaseAnonKey = String.fromEnvironment('SUPABASE_ANON_KEY');

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // 鎖直向：員工單手拿手機操作，橫向只會讓大按鈕被擠扁。
  await SystemChrome.setPreferredOrientations(
      [DeviceOrientation.portraitUp, DeviceOrientation.portraitDown]);

  // demo 模式整個資料層都是假的，不連 Supabase 也不碰 LINE ——
  // 否則「只是要看一眼畫面」還是得先有正式金鑰，demo 就失去意義了。
  if (!kDemoMode) {
    if (supabaseUrl.isEmpty || supabaseAnonKey.isEmpty) {
      runApp(const _ConfigErrorApp());
      return;
    }

    await Supabase.initialize(url: supabaseUrl, anonKey: supabaseAnonKey);

    // 先初始化 LINE SDK，按下登入才不用等。失敗不擋啟動 —— 已登入的人
    // 本來就不經過登入頁，為了這個白畫面反而更糟；真正按登入時還會再試一次。
    try {
      await LineLogin.setup();
    } catch (_) {
      /* 登入頁按下去時會重試並顯示具體原因 */
    }
  }

  // demo 模式把資料層換成假資料；正式建置時這層不存在，
  // 假資料也會在編譯期被移除。
  runApp(demoScope(child: const SmeOpsApp()));
}

class SmeOpsApp extends ConsumerWidget {
  const SmeOpsApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return MaterialApp.router(
      title: 'SME Ops',
      debugShowCheckedModeBanner: false,
      theme: buildAppTheme(),
      routerConfig: ref.watch(routerProvider),
    );
  }
}

/// 未帶 --dart-define 時顯示明確指引，避免開起來只看到白畫面。
class _ConfigErrorApp extends StatelessWidget {
  const _ConfigErrorApp();

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: buildAppTheme(),
      home: Scaffold(
        body: Padding(
          padding: const EdgeInsets.all(24),
          child: Center(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: const [
                Text('缺少 Supabase 設定',
                    style: TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.bold,
                        color: AppColors.danger)),
                SizedBox(height: 12),
                Text(
                  '啟動時需帶入連線參數：\n\n'
                  'flutter run \\\n'
                  '  --dart-define=SUPABASE_URL=... \\\n'
                  '  --dart-define=SUPABASE_ANON_KEY=...',
                  style: TextStyle(
                      color: AppColors.textSecondary,
                      height: 1.6,
                      fontSize: 13),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
