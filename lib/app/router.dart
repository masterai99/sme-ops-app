import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../core/auth/auth_provider.dart';
import '../core/theme/app_theme.dart';
import '../core/data/approval_api.dart';
import '../modules/approvals/approval_detail_page.dart';
import '../modules/approvals/approvals_page.dart';
import '../modules/clock/clock_page.dart';
import '../modules/home/home_page.dart';
import '../modules/me/attendance_page.dart';
import '../modules/me/balances_page.dart';
import '../modules/me/submissions_page.dart';
import '../modules/more/more_page.dart';
import '../modules/salary/salary_page.dart';
import '../modules/requests/form_page.dart';
import '../modules/requests/requests_page.dart';
import '../modules/schedule/schedule_page.dart';
import 'login_page.dart';
import 'shell_page.dart';

/// 讓 GoRouter 在登入狀態變動時重新評估 redirect。
///
/// **沒有這個東西的話 App 會永遠卡在啟動畫面。** redirect 內是 `ref.read`，
/// 不會訂閱；啟動時身分還在讀取 → 導去 /splash → 讀完之後沒有任何事件
/// 觸發 redirect 再跑一次 → 就停在轉圈那裡。手機讀取快時可能剛好搶在第一次
/// redirect 前完成而看不出來，但那是運氣，不是正確。
class _AuthRefresh extends ChangeNotifier {
  _AuthRefresh(Ref ref) {
    ref.listen<AsyncValue<String?>>(
      lineUserIdProvider,
      (_, __) => notifyListeners(),
    );
  }
}

final routerProvider = Provider<GoRouter>((ref) {
  return GoRouter(
    initialLocation: '/home',
    refreshListenable: _AuthRefresh(ref),
    redirect: (context, state) {
      final session = ref.read(lineUserIdProvider);
      final atSplash = state.matchedLocation == '/splash';
      final atLogin = state.matchedLocation == '/login';

      // 讀不到本機身分（Keystore 壞掉、權限被拒）→ 當成未登入進登入頁，
      // 不要卡在啟動畫面。登入頁至少還有路可走。
      if (session.hasError) return atLogin ? null : '/login';

      // 身分還在讀取 → 停在啟動畫面，避免閃一下登入頁
      if (session.isLoading) return atSplash ? null : '/splash';

      final signedIn = (session.value ?? '').isNotEmpty;
      if (!signedIn) return atLogin ? null : '/login';
      if (atSplash || atLogin) return '/home';
      return null;
    },
    routes: [
      GoRoute(path: '/splash', builder: (_, __) => const _SplashPage()),
      GoRoute(path: '/login', builder: (_, __) => const LoginPage()),
      // 詳情頁在 shell 之外 —— 它是全螢幕的，不該被底部導覽蓋住
      GoRoute(
        path: '/approval',
        builder: (_, state) =>
            ApprovalDetailPage(item: state.extra! as PendingItem),
      ),
      // 表單同理：填單時底部導覽只會擋到送出鈕
      GoRoute(
        path: '/form/:id',
        builder: (_, state) =>
            FormPage(formId: state.pathParameters['id']!),
      ),
      ShellRoute(
        builder: (_, __, child) => ShellPage(child: child),
        routes: [
          GoRoute(path: '/clock', builder: (_, __) => const ClockPage()),
          GoRoute(path: '/home', builder: (_, __) => const HomePage()),
          GoRoute(path: '/schedule', builder: (_, __) => const SchedulePage()),
          GoRoute(path: '/requests', builder: (_, __) => const RequestsPage()),
          // 通知＝「待我處理」收件匣：待簽核、待辦、待確認合併成一處，
          // 員工不必自己分辨哪個是流程、哪個是簽核。
          GoRoute(path: '/inbox', builder: (_, __) => const ApprovalsPage()),
          GoRoute(path: '/more', builder: (_, __) => const MorePage()),
          GoRoute(path: '/salary', builder: (_, __) => const SalaryPage()),
          // 「我的」底下那幾頁。放在 shell 內 —— 它們是逛的，不是填的，
          // 看完要能直接切去別的分頁，不該逼人先按返回。
          GoRoute(
              path: '/balances', builder: (_, __) => const BalancesPage()),
          GoRoute(
              path: '/attendance', builder: (_, __) => const AttendancePage()),
          GoRoute(
              path: '/submissions',
              builder: (_, __) => const SubmissionsPage()),
        ],
      ),
    ],
  );
});

/// 啟動畫面。
///
/// 正常情況只閃一下。但讀取本機身分若異常久，一個沒有盡頭的轉圈等同於白屏 ——
/// 使用者不知道是壞了還是在等。超過幾秒就給出說明與出路。
class _SplashPage extends StatefulWidget {
  const _SplashPage();

  @override
  State<_SplashPage> createState() => _SplashPageState();
}

class _SplashPageState extends State<_SplashPage> {
  bool _slow = false;
  Timer? _t;

  @override
  void initState() {
    super.initState();
    _t = Timer(const Duration(seconds: 6), () {
      if (mounted) setState(() => _slow = true);
    });
  }

  @override
  void dispose() {
    _t?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(Gap.xl),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const CircularProgressIndicator(),
              if (_slow) ...[
                const SizedBox(height: Gap.lg),
                const Text('讀取登入狀態比預期久',
                    style: TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w600,
                        color: AppColors.text)),
                const SizedBox(height: Gap.xs),
                const Text('可以改用 LINE 重新登入',
                    textAlign: TextAlign.center,
                    style:
                        TextStyle(fontSize: 14, color: AppColors.textSecondary)),
                const SizedBox(height: Gap.lg),
                SizedBox(
                  height: kTouchMin,
                  child: FilledButton(
                    onPressed: () => context.go('/login'),
                    child: const Text('前往登入'),
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
