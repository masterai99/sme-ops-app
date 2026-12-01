import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/auth/auth_provider.dart';
import '../core/data/api.dart';
import '../core/theme/app_theme.dart';

/// 登入頁。
///
/// 正式版走 LINE 原生登入（flutter_line_sdk）取得 lineUserId —— 需先在
/// LINE Developers 建立 LINE Login channel 並填入 iOS/Android 的 bundle id，
/// 尚未設定前先以手動輸入 LINE User ID 運作，可直接接真實資料驗證後端串接。
class LoginPage extends ConsumerStatefulWidget {
  const LoginPage({super.key});

  @override
  ConsumerState<LoginPage> createState() => _LoginPageState();
}

class _LoginPageState extends ConsumerState<LoginPage> {
  final _ctrl = TextEditingController();
  bool _busy = false;
  String? _error;

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  Future<void> _signIn() async {
    final id = _ctrl.text.trim();
    if (id.isEmpty) {
      setState(() => _error = '請輸入 LINE User ID');
      return;
    }
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      // 先向後端確認這個身分真的綁得到員工，避免存進一個無效 id
      final me = await Api(id).me();
      if (me == null || me['id'] == null) {
        setState(() => _error = '找不到對應的員工，請確認此 LINE 帳號已完成綁定');
        return;
      }
      await ref.read(authControllerProvider).signIn(
            lineUserId: id,
            displayName: me['name'] as String?,
          );
    } catch (e) {
      setState(() => _error = '登入失敗：$e');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.symmetric(horizontal: 28, vertical: 32),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Icon(Icons.badge_outlined, size: 56, color: AppColors.primary),
                const SizedBox(height: 20),
                const Text('SME Ops',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                        fontSize: 28,
                        fontWeight: FontWeight.bold,
                        color: AppColors.text)),
                const SizedBox(height: 6),
                const Text('員工行動工作站',
                    textAlign: TextAlign.center,
                    style: TextStyle(color: AppColors.textSecondary)),
                const SizedBox(height: 36),
                TextField(
                  controller: _ctrl,
                  autocorrect: false,
                  enableSuggestions: false,
                  decoration: const InputDecoration(
                    labelText: 'LINE User ID',
                    hintText: 'U 開頭 33 碼',
                    prefixIcon: Icon(Icons.person_outline),
                  ),
                  onSubmitted: (_) => _busy ? null : _signIn(),
                ),
                if (_error != null) ...[
                  const SizedBox(height: 12),
                  Text(_error!,
                      style: const TextStyle(color: AppColors.danger, fontSize: 13)),
                ],
                const SizedBox(height: 20),
                FilledButton(
                  onPressed: _busy ? null : _signIn,
                  child: _busy
                      ? const SizedBox(
                          width: 20,
                          height: 20,
                          child: CircularProgressIndicator(strokeWidth: 2))
                      : const Text('登入'),
                ),
                const SizedBox(height: 24),
                const Text(
                  'LINE 原生登入尚未接上，目前以手動輸入身分驗證後端串接。',
                  textAlign: TextAlign.center,
                  style: TextStyle(color: AppColors.textMuted, fontSize: 12),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
