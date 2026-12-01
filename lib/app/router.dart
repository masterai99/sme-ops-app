import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../core/auth/auth_provider.dart';
import '../core/theme/app_theme.dart';
import '../modules/approvals/approvals_page.dart';
import '../modules/clock/clock_page.dart';
import '../modules/more/more_page.dart';
import '../modules/requests/requests_page.dart';
import '../modules/schedule/schedule_page.dart';
import 'login_page.dart';
import 'shell_page.dart';

final routerProvider = Provider<GoRouter>((ref) {
  return GoRouter(
    initialLocation: '/clock',
    redirect: (context, state) {
      final session = ref.read(lineUserIdProvider);

      // 身分還在讀取 → 停在啟動畫面，避免閃一下登入頁
      if (session.isLoading) {
        return state.matchedLocation == '/splash' ? null : '/splash';
      }

      final signedIn = (session.value ?? '').isNotEmpty;
      final atAuthPage =
          state.matchedLocation == '/login' || state.matchedLocation == '/splash';

      if (!signedIn) return atAuthPage && state.matchedLocation == '/login' ? null : '/login';
      if (atAuthPage) return '/clock';
      return null;
    },
    routes: [
      GoRoute(path: '/splash', builder: (_, __) => const _SplashPage()),
      GoRoute(path: '/login', builder: (_, __) => const LoginPage()),
      ShellRoute(
        builder: (_, __, child) => ShellPage(child: child),
        routes: [
          GoRoute(path: '/clock', builder: (_, __) => const ClockPage()),
          GoRoute(path: '/schedule', builder: (_, __) => const SchedulePage()),
          GoRoute(path: '/requests', builder: (_, __) => const RequestsPage()),
          GoRoute(path: '/approvals', builder: (_, __) => const ApprovalsPage()),
          GoRoute(path: '/more', builder: (_, __) => const MorePage()),
        ],
      ),
    ],
  );
});

class _SplashPage extends StatelessWidget {
  const _SplashPage();

  @override
  Widget build(BuildContext context) {
    return const Scaffold(
      body: Center(
        child: CircularProgressIndicator(color: AppColors.cyan),
      ),
    );
  }
}
